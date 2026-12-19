-- Staging is separate from listing files so removed and abandoned uploads
-- never appear in a submitted request. Only the signed ticket hash is stored.
ALTER TABLE moveon.upload_sessions ADD COLUMN request_hash bytea;
CREATE TABLE moveon.upload_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES moveon.upload_sessions,
  kind text NOT NULL CHECK (kind IN ('photos','documents')),
  name moveon.filled NOT NULL,
  mime moveon.filled NOT NULL,
  bytes integer NOT NULL CHECK (bytes > 0),
  ticket_hash bytea UNIQUE,
  expires_at timestamptz NOT NULL,
  received_at timestamptz,
  verified_at timestamptz,
  storage_key moveon.filled UNIQUE,
  stored_bytes integer CHECK(stored_bytes > 0),
  CHECK (verified_at IS NULL OR
    (received_at IS NOT NULL AND storage_key IS NOT NULL AND stored_bytes IS NOT NULL))
);
CREATE INDEX slots_by_session ON moveon.upload_slots(session_id);
