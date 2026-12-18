CREATE TABLE moveon.status_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  listing_id uuid NOT NULL REFERENCES moveon.listings,
  old_status moveon.status,
  new_status moveon.status NOT NULL,
  admin_id moveon.filled,
  note text,
  changed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK ((new_status='submitted') = (admin_id IS NULL))
);
CREATE INDEX history_listing ON moveon.status_history(listing_id,id);

-- Inputs for one transition only. The BEFORE trigger consumes these, so a previous
-- reviewer or reason can never be silently reused. Admin IDs are Cognito subjects.
ALTER TABLE moveon.listings ADD COLUMN transition_admin moveon.filled,
                            ADD COLUMN transition_note text;

CREATE FUNCTION moveon.allowed_transition(previous moveon.status, target moveon.status)
RETURNS boolean LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT CASE previous
    WHEN 'submitted' THEN target='under_review'
    WHEN 'under_review' THEN target IN ('more_info_required','approved','rejected')
    WHEN 'more_info_required' THEN target IN ('submitted','rejected')
    WHEN 'approved' THEN target IN ('published','rejected','archived')
    WHEN 'published' THEN target IN ('inactive','archived')
    WHEN 'inactive' THEN target IN ('published','archived')
    WHEN 'rejected' THEN target IN ('under_review','archived')
    ELSE false
  END
$$;

CREATE FUNCTION moveon.check_rates(vehicle uuid, publishing boolean)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT FROM moveon.rates WHERE listing_id=vehicle AND owner_paise IS NOT NULL) THEN
    RAISE EXCEPTION 'At least one numeric owner rate is required' USING ERRCODE='23514';
  END IF;
  IF publishing AND EXISTS (
    SELECT FROM moveon.rates WHERE listing_id=vehicle
    AND (needs_recheck OR (customer_paise IS NULL AND NOT quote_required))
  ) THEN
    RAISE EXCEPTION 'Review every rate and set a customer price or quote required' USING ERRCODE='23514';
  END IF;
END
$$;

CREATE FUNCTION moveon.guard_status() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    IF NEW.status <> 'submitted' OR NEW.first_published_at IS NOT NULL OR
       NEW.transition_admin IS NOT NULL OR NEW.transition_note IS NOT NULL THEN
      RAISE EXCEPTION 'A new listing must start as submitted' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.first_published_at IS DISTINCT FROM OLD.first_published_at OR
     NEW.reference IS DISTINCT FROM OLD.reference OR NEW.idempotency_key <> OLD.idempotency_key THEN
    RAISE EXCEPTION 'Cannot modify publication or submission identifiers' USING ERRCODE='23514';
  END IF;
  IF NOT moveon.allowed_transition(OLD.status,NEW.status) THEN
    RAISE EXCEPTION 'Invalid listing transition: % to %', OLD.status, NEW.status USING ERRCODE='23514';
  END IF;
  IF NEW.status IN ('more_info_required','rejected') AND
     coalesce(NEW.transition_note,'') !~ '[^[:space:]]' THEN
    RAISE EXCEPTION 'A reason is required' USING ERRCODE='23514';
  END IF;
  IF NEW.status='published' THEN
    PERFORM moveon.check_rates(NEW.id,true);
    NEW.first_published_at := coalesce(OLD.first_published_at,clock_timestamp());
  END IF;

  INSERT INTO moveon.status_history(listing_id,old_status,new_status,admin_id,note)
    VALUES (OLD.id,OLD.status,NEW.status,NEW.transition_admin,NEW.transition_note);
  NEW.transition_admin := NULL;
  NEW.transition_note := NULL;
  RETURN NEW;
END
$$;
CREATE TRIGGER guard_status BEFORE INSERT OR UPDATE OF status,transition_admin,transition_note,
  first_published_at,reference,idempotency_key ON moveon.listings
  FOR EACH ROW EXECUTE FUNCTION moveon.guard_status();

CREATE FUNCTION moveon.record_submission() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    INSERT INTO moveon.status_history(listing_id,new_status) VALUES (NEW.id,'submitted');
  END IF;
  IF NEW.status='submitted' THEN
    INSERT INTO moveon.notifications(listing_id) VALUES (NEW.id);
  END IF;
  IF NEW.status <> 'more_info_required' THEN
    UPDATE moveon.edit_tokens SET revoked_at=clock_timestamp()
      WHERE listing_id=NEW.id AND revoked_at IS NULL;
  END IF;
  RETURN NULL;
END
$$;
CREATE TRIGGER on_submission AFTER INSERT OR UPDATE OF status ON moveon.listings
  FOR EACH ROW EXECUTE FUNCTION moveon.record_submission();

CREATE FUNCTION moveon.transition(vehicle uuid, target moveon.status, cognito_sub text, reason text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  UPDATE moveon.listings SET status=target, transition_admin=cognito_sub, transition_note=reason
    WHERE id=vehicle;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown listing'; END IF;
END
$$;

CREATE FUNCTION moveon.guard_rate() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  listing moveon.listings%ROWTYPE;
BEGIN
  IF TG_OP='UPDATE' AND (OLD.listing_id, OLD.period) <> (NEW.listing_id, NEW.period) THEN
    RAISE EXCEPTION 'Cannot move a rate between listings or periods' USING ERRCODE='23514';
  END IF;
  -- Serialize changes with publishing on the same listing.
  SELECT * INTO listing FROM moveon.listings WHERE id=coalesce(NEW.listing_id,OLD.listing_id) FOR UPDATE;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  IF listing.status='published' AND NEW.customer_paise IS NULL AND NOT NEW.quote_required THEN
    RAISE EXCEPTION 'Cannot remove a published customer price' USING ERRCODE='23514';
  END IF;
  IF (listing.first_published_at IS NOT NULL OR listing.status='approved') AND
     ((TG_OP='INSERT' AND listing.first_published_at IS NOT NULL) OR
      (TG_OP='UPDATE' AND NEW.owner_paise IS DISTINCT FROM OLD.owner_paise)) THEN
    IF listing.status='published' THEN
      NEW.customer_paise := OLD.customer_paise;
      NEW.quote_required := OLD.quote_required;
    END IF;
    NEW.needs_recheck := true;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER guard_rate BEFORE INSERT OR UPDATE OR DELETE ON moveon.rates
  FOR EACH ROW EXECUTE FUNCTION moveon.guard_rate();

-- Parent and child rows are created together. Validate the final transaction state.
CREATE FUNCTION moveon.validate_listing() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  vehicle uuid;
BEGIN
  IF TG_TABLE_NAME='listings' THEN vehicle := NEW.id;
  ELSE vehicle := coalesce(OLD.listing_id,NEW.listing_id);
  END IF;
  PERFORM moveon.check_rates(vehicle,false);
  IF (SELECT count(DISTINCT kind) FROM moveon.consents WHERE listing_id=vehicle) <> 4 THEN
    RAISE EXCEPTION 'All four versioned consents are required' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END
$$;
CREATE CONSTRAINT TRIGGER complete_submission AFTER INSERT ON moveon.listings
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION moveon.validate_listing();
CREATE CONSTRAINT TRIGGER require_numeric_rate AFTER UPDATE OR DELETE ON moveon.rates
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION moveon.validate_listing();

CREATE FUNCTION moveon.reject_rewrite() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE='23514';
END
$$;
CREATE TRIGGER preserve_consents BEFORE UPDATE OR DELETE ON moveon.consents
  FOR EACH ROW EXECUTE FUNCTION moveon.reject_rewrite();
CREATE TRIGGER preserve_history BEFORE UPDATE OR DELETE ON moveon.status_history
  FOR EACH ROW EXECUTE FUNCTION moveon.reject_rewrite();
CREATE TRIGGER preserve_audit BEFORE UPDATE OR DELETE ON moveon.admin_audit
  FOR EACH ROW EXECUTE FUNCTION moveon.reject_rewrite();

-- The confirmation is attributed to admin_id. There is no bookings table.
CREATE FUNCTION moveon.guard_document_audit() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.action='delete_documents' THEN
    PERFORM 1 FROM moveon.listings WHERE id=NEW.listing_id AND status IN ('rejected','archived') FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Only rejected or archived listings are eligible for document deletion' USING ERRCODE='23514';
    END IF;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER check_document_audit BEFORE INSERT ON moveon.admin_audit
  FOR EACH ROW EXECUTE FUNCTION moveon.guard_document_audit();

-- Only this allowlist is intended for the future read-only marketplace role.
CREATE VIEW moveon.published_vehicles WITH (security_barrier=true) AS
SELECT l.id,l.title,l.category,l.style,l.city,l.summary,l.description,l.condition,
       l.length,l.width,l.height,l.dimension_unit,l.equipment,l.power_sources,
       l.event_use,l.business_use,l.availability,l.available_from,l.preferred_periods,
       (SELECT jsonb_agg(jsonb_build_object('period',r.period,'customerPaise',r.customer_paise,
               'quoteRequired',r.quote_required) ORDER BY r.period)
          FROM moveon.rates r WHERE r.listing_id=l.id) AS prices,
       coalesce((SELECT jsonb_agg(f.public_key ORDER BY f.cover DESC,f.position)
          FROM moveon.files f JOIN moveon.upload_sessions s ON s.id=f.session_id
          WHERE s.listing_id=l.id AND f.kind='photo' AND f.approved_by IS NOT NULL
            AND f.deleted_at IS NULL AND f.public_key IS NOT NULL),'[]'::jsonb) AS photos
FROM moveon.listings l WHERE l.status='published';
