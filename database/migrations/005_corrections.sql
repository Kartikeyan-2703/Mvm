-- Keep the original respondent separate from an admin-linked owner profile.
ALTER TABLE moveon.listings ADD COLUMN respondent_id uuid REFERENCES moveon.owners;
UPDATE moveon.listings l SET respondent_id=(
  SELECT (detail->>'from')::uuid FROM moveon.admin_audit
  WHERE listing_id=l.id AND action='Linked owner' ORDER BY id LIMIT 1
);
ALTER TABLE moveon.files ADD COLUMN superseded_at timestamptz;
ALTER TABLE moveon.edit_tokens ADD COLUMN issued_by text;

-- Committed revocation precedes removal from storage. Failed unlinks can be retried.
CREATE TABLE moveon.pending_removals (
  file_id uuid PRIMARY KEY REFERENCES moveon.files,
  storage_key text UNIQUE NOT NULL
);
