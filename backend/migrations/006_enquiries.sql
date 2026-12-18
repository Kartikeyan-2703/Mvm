CREATE TABLE moveon.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text UNIQUE NOT NULL DEFAULT ('MOV-ENQ-' || upper(replace(gen_random_uuid()::text,'-',''))),
  request_key uuid UNIQUE NOT NULL,
  digest bytea NOT NULL,
  source text NOT NULL CHECK (source IN ('contact','vehicle','event')),
  listing_id uuid REFERENCES moveon.listings,
  listing_title text,
  details jsonb NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','following_up','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  revision integer NOT NULL DEFAULT 1,
  CHECK ((source='vehicle')=(listing_id IS NOT NULL))
);
CREATE INDEX enquiries_latest ON moveon.enquiries(created_at DESC);
CREATE INDEX enquiries_duplicate ON moveon.enquiries(digest,created_at DESC);
CREATE TABLE moveon.enquiry_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  enquiry_id uuid NOT NULL REFERENCES moveon.enquiries,
  admin_id moveon.filled NOT NULL,
  status text NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX enquiry_changes ON moveon.enquiry_history(enquiry_id,id);
CREATE TRIGGER preserve_enquiry_history BEFORE UPDATE OR DELETE ON moveon.enquiry_history
FOR EACH ROW EXECUTE FUNCTION moveon.reject_rewrite();

ALTER TABLE moveon.edit_tokens ADD COLUMN rates_only boolean NOT NULL DEFAULT false;
CREATE TABLE moveon.rate_changes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  listing_id uuid NOT NULL REFERENCES moveon.listings,
  period moveon.period NOT NULL,
  old_paise moveon.paise,
  new_paise moveon.paise,
  changed_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TRIGGER preserve_rate_changes BEFORE UPDATE OR DELETE ON moveon.rate_changes
FOR EACH ROW EXECUTE FUNCTION moveon.reject_rewrite();
