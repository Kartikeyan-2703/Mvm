-- Keep historical follow-ups and quotes intact until their owners classify them.
ALTER TABLE moveon.enquiries DROP CONSTRAINT enquiries_status_check,
  ADD CONSTRAINT enquiries_status_check CHECK (status IN (
    'new','contacted','awaiting_owner_response','availability_confirmed',
    'converted','cancelled','closed','following_up','quoted'
  ));
