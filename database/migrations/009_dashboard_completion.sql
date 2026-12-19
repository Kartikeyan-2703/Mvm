-- Safe additive migration for admin dashboard completion rules.
CREATE SEQUENCE IF NOT EXISTS moveon.enquiry_seq;
SELECT setval(
  'moveon.enquiry_seq',
  GREATEST(
    1,
    COALESCE(
      (SELECT max(substring(reference FROM '^MOV-ENQ-(\d+)$')::bigint) FROM moveon.enquiries WHERE reference ~ '^MOV-ENQ-\d+$'),
      0
    )
  ),
  EXISTS (SELECT 1 FROM moveon.enquiries WHERE reference ~ '^MOV-ENQ-\d+$')
);
ALTER TABLE moveon.enquiries
  ALTER COLUMN reference SET DEFAULT ('MOV-ENQ-' || to_char(nextval('moveon.enquiry_seq'), 'FM9999999999999000000'));

-- Convert pre-existing pending bookings safely to awaiting_confirmation.
UPDATE moveon.operations
  SET status = 'awaiting_confirmation'
  WHERE section = 'bookings' AND status = 'pending';

-- Allow repeated payment references after explicit confirmation (double-clicks stay blocked by moveon.commands).
DROP INDEX IF EXISTS moveon.movement_reference;

-- Support manual duplicate linking on owners without merging histories.
ALTER TABLE moveon.owners ADD COLUMN IF NOT EXISTS linked_to uuid REFERENCES moveon.owners;
