CREATE SEQUENCE moveon.ops_seq;
CREATE FUNCTION moveon.ref(prefix text) RETURNS text LANGUAGE sql VOLATILE AS $$
 SELECT 'MOV-'||prefix||'-'||to_char(nextval('moveon.ops_seq'),'FM9999999999999000000')
$$;
ALTER TABLE moveon.owners ADD COLUMN reference text UNIQUE NOT NULL DEFAULT moveon.ref('OWN'),
 ADD COLUMN revision integer NOT NULL DEFAULT 1, ADD COLUMN account text NOT NULL DEFAULT 'active',
 ADD COLUMN verification text NOT NULL DEFAULT 'new', ADD COLUMN notes text;
ALTER TABLE moveon.listings ADD COLUMN featured integer, ADD COLUMN updated_at timestamptz DEFAULT now(),
 ADD COLUMN review_required boolean DEFAULT false;
CREATE TABLE moveon.customers(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), reference text UNIQUE NOT NULL DEFAULT moveon.ref('CUS'),
 name moveon.filled NOT NULL, phone moveon.phone NOT NULL,email text,city text,notes text,preferences text,
 account text NOT NULL DEFAULT 'active', linked_to uuid REFERENCES moveon.customers,
 revision int NOT NULL DEFAULT 1,created_at timestamptz DEFAULT now());
ALTER TABLE moveon.enquiries DROP CONSTRAINT enquiries_status_check,
 ADD CHECK(status IN('new','contacted','following_up','quoted','closed','cancelled','converted')),
 ADD COLUMN customer_id uuid REFERENCES moveon.customers, ADD COLUMN assigned text, ADD COLUMN follow_up date;
CREATE FUNCTION moveon.profile() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.customer_id IS NULL THEN
 INSERT INTO moveon.customers(name,phone,email,city)
 VALUES(NEW.details->>'name',CASE WHEN NEW.details->>'phone' LIKE '+%' THEN NEW.details->>'phone'
 WHEN length(NEW.details->>'phone')=10 THEN '+91'||(NEW.details->>'phone') ELSE '+'||(NEW.details->>'phone') END,
 nullif(NEW.details->>'email',''),NEW.details->>'city') RETURNING id INTO NEW.customer_id;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER profile BEFORE INSERT OR UPDATE ON moveon.enquiries FOR EACH ROW EXECUTE FUNCTION moveon.profile();
UPDATE moveon.enquiries SET customer_id=NULL;
ALTER TABLE moveon.enquiries ALTER COLUMN customer_id SET NOT NULL;

CREATE TABLE moveon.staff(id text PRIMARY KEY, credential text,active boolean NOT NULL DEFAULT true,
 super boolean NOT NULL DEFAULT false,permissions text[] NOT NULL DEFAULT '{}',revision int DEFAULT 1,created_at timestamptz DEFAULT now());
CREATE TABLE moveon.operations(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), section text NOT NULL,reference text UNIQUE NOT NULL,
 listing_id uuid REFERENCES moveon.listings,owner_id uuid REFERENCES moveon.owners,
 customer_id uuid REFERENCES moveon.customers,enquiry_id uuid UNIQUE REFERENCES moveon.enquiries,
 booking_id uuid REFERENCES moveon.operations,status text NOT NULL, data jsonb NOT NULL,
 revision integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX operations_section ON moveon.operations(section,created_at);
CREATE INDEX operations_booking ON moveon.operations(booking_id);
CREATE UNIQUE INDEX movement_reference ON moveon.operations(lower(btrim(data->>'transaction'))) WHERE section='finance' AND status NOT IN ('failed','pending','processing','on_hold') AND data->>'transaction'<>'';
CREATE UNIQUE INDEX single_setting ON moveon.operations(section,(data->>'name')) WHERE section IN ('settings','locations','options');
CREATE TABLE moveon.reserved_days(
 listing_id uuid REFERENCES moveon.listings, day date, operation uuid NOT NULL REFERENCES moveon.operations,
 expires timestamptz, PRIMARY KEY(listing_id,day));
CREATE INDEX occupied ON moveon.reserved_days(operation);
CREATE TABLE moveon.evidence(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),operation uuid NOT NULL REFERENCES moveon.operations,
 mime text NOT NULL, purpose text NOT NULL, bytes bytea NOT NULL,admin text NOT NULL,created_at timestamptz DEFAULT now());
CREATE TABLE moveon.commands(id uuid PRIMARY KEY,admin text NOT NULL,result jsonb NOT NULL);
CREATE TABLE moveon.activity(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, admin text NOT NULL, section text NOT NULL,record text,
 action text NOT NULL, reason text, before_value jsonb,after_value jsonb,created_at timestamptz DEFAULT clock_timestamp());
CREATE TRIGGER immutable BEFORE UPDATE OR DELETE ON moveon.activity FOR EACH ROW EXECUTE FUNCTION moveon.reject_rewrite();
CREATE FUNCTION moveon.capture() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v jsonb:=to_jsonb(NEW)-'credential'-'digest'-'idempotency_key'-'request_key';
BEGIN
 INSERT INTO moveon.activity(admin,section,record,action,reason,before_value,after_value)
 VALUES(coalesce(nullif(current_setting('moveon.actor',true),''),'public'),coalesce(v->>'section',TG_TABLE_NAME),
 coalesce(v->>'id',v->>'listing_id'),coalesce(nullif(current_setting('moveon.action',true),''),TG_OP),
 current_setting('moveon.reason',true),to_jsonb(OLD)-'credential'-'digest'-'idempotency_key'-'request_key',v);
 RETURN NEW;
END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['operations','staff','owners','customers','enquiries','listings','rates'] LOOP
 EXECUTE format('CREATE TRIGGER track AFTER INSERT OR UPDATE ON moveon.%I FOR EACH ROW EXECUTE FUNCTION moveon.capture()',t);
 END LOOP;
END $$;
CREATE TABLE moveon.seen(event bigint REFERENCES moveon.activity,admin text,PRIMARY KEY(event,admin));
CREATE TABLE moveon.reminders(key text PRIMARY KEY);

-- Retain historic option keys when an option is renamed or retired.
INSERT INTO moveon.operations(section,reference,status,data)
 SELECT 'options',moveon.ref('OPT'),'active',jsonb_build_object('name',name,'visible','yes','position',n::text,'group',
 CASE WHEN n<=3 THEN 'category' WHEN n<=11 THEN 'cooking' WHEN n<=16 THEN 'storage'
 WHEN n<=23 THEN 'preparation and serving' ELSE 'cleaning and safety' END)
 FROM unnest(ARRAY['truck','cart','trailer','burner','range','fryer','griddle','grill','oven','microwave','other_cooking',
 'refrigerator','freezer','chiller','cabinets','other_storage','prep_counter','worktable',
 'serving_counter','serving_window','display_cabinet','exhaust','other_serving','sink',
 'handwashing','extinguisher','first_aid','waste_bin','other_safety']) WITH ORDINALITY AS t(name,n);
ALTER TABLE moveon.listings DROP CONSTRAINT listings_category_check, DROP CONSTRAINT listings_equipment_check;
CREATE FUNCTION moveon.check_options() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF (TG_OP='INSERT' OR OLD.category IS DISTINCT FROM NEW.category) AND NOT EXISTS
 (SELECT FROM moveon.operations WHERE section='options' AND status='active' AND data->>'group'='category' AND data->>'name'=NEW.category)
 THEN RAISE check_violation USING MESSAGE='Invalid category'; END IF;
 IF EXISTS(SELECT FROM unnest(NEW.equipment) AS item WHERE NOT EXISTS
 (SELECT FROM moveon.operations WHERE section='options' AND status='active' AND data->>'group'<>'category' AND data->>'name'=item)
 AND (TG_OP='INSERT' OR NOT item=ANY(OLD.equipment)))
 THEN RAISE check_violation USING MESSAGE='Invalid equipment'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER catalogue_options BEFORE INSERT OR UPDATE OF category,equipment ON moveon.listings
 FOR EACH ROW EXECUTE FUNCTION moveon.check_options();

CREATE TABLE moveon.delivery_log(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 event bigint NOT NULL REFERENCES moveon.activity, attempt integer NOT NULL,
 recipients text, message text NOT NULL, status text NOT NULL, failure text,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(event,attempt));
CREATE TRIGGER immutable_delivery BEFORE UPDATE OR DELETE ON moveon.delivery_log FOR EACH ROW EXECUTE FUNCTION moveon.reject_rewrite();
