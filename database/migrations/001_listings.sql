-- Apply in a transaction. No extensions, provider-specific roles or auth tables.
CREATE SCHEMA moveon;
REVOKE ALL ON SCHEMA moveon FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA moveon REVOKE ALL ON TABLES FROM PUBLIC;

CREATE DOMAIN moveon.filled AS text CHECK (VALUE ~ '[^[:space:]]');
CREATE DOMAIN moveon.phone AS text CHECK (VALUE ~ '^\+[1-9][0-9]{7,14}$');
CREATE DOMAIN moveon.pin AS text CHECK (VALUE ~ '^[1-9][0-9]{5}$');
CREATE DOMAIN moveon.positive AS numeric CHECK (VALUE > 0 AND VALUE < 'Infinity'::numeric);
CREATE DOMAIN moveon.paise AS bigint CHECK (VALUE >= 0);
CREATE TYPE moveon.condition AS ENUM ('excellent','good','fair','needs_repair');
CREATE TYPE moveon.period AS ENUM ('daily','weekly','monthly','event');
CREATE TYPE moveon.duration_unit AS ENUM ('days','weeks','months');
CREATE TYPE moveon.status AS ENUM (
  'submitted','under_review','more_info_required','approved','rejected','published','inactive','archived'
);

-- Unverified contacts are searchable but never unique. Linking is an admin decision.
CREATE TABLE moveon.owners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name moveon.filled NOT NULL CHECK (length(full_name) <= 200),
  owner_type text NOT NULL CHECK (owner_type IN ('individual','business')),
  business_name moveon.filled,
  business_contact moveon.filled,
  mobile moveon.phone NOT NULL,
  whatsapp moveon.phone NOT NULL,
  email text NOT NULL CHECK (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  contact_preference text NOT NULL CHECK (contact_preference IN ('phone','whatsapp','email')),
  address moveon.filled NOT NULL,
  city moveon.filled NOT NULL,
  state moveon.filled NOT NULL,
  pin moveon.pin NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (owner_type <> 'business' OR (business_name IS NOT NULL AND business_contact IS NOT NULL))
);
CREATE INDEX owner_mobile ON moveon.owners(mobile);
CREATE INDEX owner_email ON moveon.owners(lower(email));

CREATE SEQUENCE moveon.reference_seq;
CREATE TABLE moveon.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES moveon.owners,
  idempotency_key uuid NOT NULL UNIQUE,
  reference text NOT NULL UNIQUE DEFAULT
    ('MOV-LST-' || to_char(nextval('moveon.reference_seq'), 'FM9999999999999000000')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  status moveon.status NOT NULL DEFAULT 'submitted',
  first_published_at timestamptz,
  title moveon.filled NOT NULL,
  category text NOT NULL CHECK (category IN ('truck','cart','trailer')),
  style text,
  summary moveon.filled NOT NULL,
  description moveon.filled NOT NULL,
  manufacture_year integer CHECK (manufacture_year BETWEEN 1 AND extract(year FROM current_date)),
  condition moveon.condition NOT NULL,
  ownership text NOT NULL CHECK (ownership IN ('self','company','leased_authorized')),
  registration_applicable boolean NOT NULL,
  registration_number moveon.filled,
  make_model text,
  operational boolean NOT NULL,
  operational_explanation moveon.filled,
  CHECK (registration_applicable = (registration_number IS NOT NULL)),
  CHECK (operational OR operational_explanation IS NOT NULL),

  length moveon.positive NOT NULL,
  width moveon.positive NOT NULL,
  height moveon.positive NOT NULL,
  dimension_unit text NOT NULL CHECK (dimension_unit IN ('ft','m')),
  weight_kg moveon.positive,
  interior_layout text,
  seating boolean,
  seating_description text,
  restrictions text,

  equipment text[] NOT NULL,
  equipment_other text,
  equipment_condition moveon.condition,
  equipment_notes text,
  serving_windows integer CHECK (serving_windows > 0),
  exclusions boolean NOT NULL,
  excluded_appliances moveon.filled,
  CHECK (equipment <@ ARRAY['burner','range','fryer','griddle','grill','oven','microwave','other_cooking',
    'refrigerator','freezer','chiller','cabinets','other_storage','prep_counter','worktable',
    'serving_counter','serving_window','display_cabinet','exhaust','other_serving','sink',
    'handwashing','extinguisher','first_aid','waste_bin','other_safety']),
  CHECK (('serving_window' = ANY(equipment)) = (serving_windows IS NOT NULL)),
  CHECK (NOT exclusions OR excluded_appliances IS NOT NULL),
  electrical boolean NOT NULL,
  power_sources text[] NOT NULL,
  voltage moveon.positive,
  generator_kva moveon.positive,
  outlets integer CHECK (outlets >= 0),
  electrical_notes text,
  CHECK (power_sources <@ ARRAY['external','generator','battery','inverter']),
  CHECK (electrical = (cardinality(power_sources) > 0)),
  CHECK (('generator' = ANY(power_sources)) = (generator_kva IS NOT NULL)),
  fresh_tank boolean NOT NULL,
  fresh_litres moveon.positive,
  waste_tank boolean NOT NULL,
  waste_litres moveon.positive,
  external_water boolean NOT NULL,
  drainage text,
  water_notes text,
  CHECK (fresh_tank = (fresh_litres IS NOT NULL)),
  CHECK (waste_tank = (waste_litres IS NOT NULL)),

  deposit_paise moveon.paise NOT NULL,
  min_duration moveon.positive NOT NULL,
  min_unit moveon.duration_unit NOT NULL,
  max_duration moveon.positive,
  max_unit moveon.duration_unit,
  CHECK ((max_duration IS NULL) = (max_unit IS NULL)),
  CHECK (min_unit <> max_unit OR max_duration >= min_duration),
  negotiable boolean NOT NULL,
  delivery_charge text NOT NULL CHECK (delivery_charge IN ('fixed','negotiable','unavailable')),
  delivery_paise moveon.paise,
  setup_paise moveon.paise,
  other_charges text,
  taxes text NOT NULL CHECK (taxes IN ('included','excluded','unconfirmed')),
  CHECK ((delivery_charge = 'fixed') = (delivery_paise IS NOT NULL)),

  city moveon.filled NOT NULL,
  pickup_address moveon.filled NOT NULL,
  pin moveon.pin NOT NULL,
  availability text NOT NULL CHECK (availability IN ('now','from_date','seasonal','contact')),
  available_from date CHECK (isfinite(available_from)),
  preferred_periods moveon.period[] NOT NULL CHECK (cardinality(preferred_periods) > 0 AND array_position(preferred_periods,NULL) IS NULL),
  event_use boolean NOT NULL,
  business_use boolean NOT NULL,
  delivery boolean NOT NULL,
  pickup boolean NOT NULL,
  delivery_radius_km moveon.positive,
  availability_notes text,
  CHECK ((availability = 'from_date') = (available_from IS NOT NULL)),
  CHECK (delivery = (delivery_radius_km IS NOT NULL)),
  CHECK (delivery = (delivery_charge <> 'unavailable')),

  inspection boolean NOT NULL,
  inspection_locality moveon.filled,
  defects moveon.filled NOT NULL,
  maintenance text,
  special_conditions text,
  additional_info text,
  CHECK (NOT inspection OR inspection_locality IS NOT NULL)
);
CREATE INDEX listings_owner ON moveon.listings(owner_id);
CREATE INDEX listings_queue ON moveon.listings(status, submitted_at DESC);
CREATE INDEX listings_location ON moveon.listings(city,category);

-- A row represents an offered rate. Final customer prices may override calculated values.
CREATE TABLE moveon.rates (
  listing_id uuid NOT NULL REFERENCES moveon.listings,
  period moveon.period NOT NULL,
  owner_paise moveon.paise,
  commission_type text CHECK (commission_type IN ('percent','fixed')),
  commission_value numeric CHECK (commission_value >= 0 AND commission_value < 'Infinity'::numeric),
  customer_paise moveon.paise,
  quote_required boolean NOT NULL DEFAULT false,
  needs_recheck boolean NOT NULL DEFAULT false,
  PRIMARY KEY (listing_id, period),
  CHECK (owner_paise IS NOT NULL OR period = 'event'),
  CHECK ((commission_type IS NULL) = (commission_value IS NULL)),
  CHECK (commission_type <> 'fixed' OR commission_value = trunc(commission_value)),
  CHECK (NOT quote_required OR customer_paise IS NULL),
  CHECK (customer_paise IS NULL OR commission_type IS NOT NULL)
);
COMMENT ON COLUMN moveon.rates.commission_value IS 'Percent points or integer paise for fixed commissions';

CREATE TABLE moveon.consents (
  listing_id uuid NOT NULL REFERENCES moveon.listings,
  kind text NOT NULL CHECK (kind IN ('terms','privacy','accuracy_authority','contact')),
  policy_version moveon.filled NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (listing_id,kind,policy_version)
);

CREATE TABLE moveon.upload_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash bytea NOT NULL UNIQUE CHECK (octet_length(token_hash)=32),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  listing_id uuid REFERENCES moveon.listings,
  CHECK (expires_at > created_at)
);
CREATE INDEX abandoned_sessions ON moveon.upload_sessions(created_at) WHERE listing_id IS NULL;
CREATE TABLE moveon.files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES moveon.upload_sessions,
  private_key moveon.filled UNIQUE,
  display_name moveon.filled NOT NULL,
  kind text NOT NULL CHECK (kind IN ('photo','document')),
  content_type moveon.filled NOT NULL,
  byte_count bigint NOT NULL CHECK (byte_count > 0),
  verified_at timestamptz,
  processed_key moveon.filled UNIQUE,
  approved_by moveon.filled,
  public_key moveon.filled UNIQUE,
  position integer CHECK (position >= 0),
  cover boolean NOT NULL DEFAULT false,
  document_type text CHECK (document_type IN ('identity','ownership','rc','insurance','business','authorization','permit','other')),
  expiry date,
  deleted_at timestamptz,
  CHECK ((deleted_at IS NULL) = (private_key IS NOT NULL)),
  CHECK ((kind='document') = (document_type IS NOT NULL)),
  CHECK (kind='photo' OR (NOT cover AND position IS NULL AND processed_key IS NULL AND public_key IS NULL)),
  CHECK (kind='document' OR verified_at IS NULL OR processed_key IS NOT NULL),
  CHECK (public_key IS NULL OR (approved_by IS NOT NULL AND verified_at IS NOT NULL))
);
CREATE INDEX files_session ON moveon.files(session_id);
CREATE TABLE moveon.admin_notes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  listing_id uuid NOT NULL REFERENCES moveon.listings,
  admin_id moveon.filled NOT NULL,
  note moveon.filled NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE moveon.admin_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  listing_id uuid NOT NULL REFERENCES moveon.listings,
  admin_id moveon.filled NOT NULL,
  action moveon.filled NOT NULL,
  file_id uuid REFERENCES moveon.files,
  no_open_deal_confirmed boolean NOT NULL DEFAULT false,
  note text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK (action <> 'delete_documents' OR no_open_deal_confirmed)
);
COMMENT ON COLUMN moveon.admin_audit.admin_id IS 'Verified Cognito sub of the acting admin';
CREATE TABLE moveon.notifications (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  listing_id uuid NOT NULL REFERENCES moveon.listings,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE moveon.notification_reads (
  notification_id bigint NOT NULL REFERENCES moveon.notifications,
  admin_id moveon.filled NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(notification_id,admin_id)
);
CREATE TABLE moveon.edit_tokens (
  token_hash bytea PRIMARY KEY CHECK (octet_length(token_hash)=32),
  listing_id uuid NOT NULL REFERENCES moveon.listings,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  CHECK (expires_at > created_at AND expires_at <= created_at + interval '168 hours')
);
CREATE UNIQUE INDEX one_open_token ON moveon.edit_tokens(listing_id) WHERE revoked_at IS NULL;
