ALTER TABLE moveon.listings ADD COLUMN revision integer NOT NULL DEFAULT 1;
ALTER TABLE moveon.admin_audit ADD COLUMN detail jsonb;
-- Expose only additional public specifications needed by the existing rental filters.
CREATE VIEW moveon.catalogue WITH (security_barrier=true) AS
SELECT v.*, l.fresh_tank OR l.external_water AS water, l.electrical, l.deposit_paise
FROM moveon.published_vehicles v JOIN moveon.listings l USING(id)
WHERE l.status='published';
