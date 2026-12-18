# Moveon listing database · Phase 1

**Verify migrations on Neon — pending.** Local verification is separate. No deployment, credentials, admin endpoints, application backend or AWS infrastructure are included.

Read [the decisions](../docs/list-your-vehicle-decisions.md) and [the full specification](../docs/list-your-vehicle-spec.md). Use Node 24 and run these commands at the repository root.

```sh
npm --prefix backend ci
npm --prefix backend test
```

The default command uses a fresh in-memory PGlite instance and ignores Neon credentials. Both database clients are development dependencies. The shared tests load the sorted PostgreSQL migrations from disk, use savepoints for test isolation, explicitly check deferred constraints and roll back the entire verification transaction, including DDL. Nothing is seeded in the application.

## Permanent migrations

Run `npm --prefix backend run migrate -- --local` for persistent PGlite in backend/.pglite.
Run `npm --prefix backend run migrate` with the direct NEON_DEV_DATABASE_URL for permanent Neon changes only after verification.
Each run locks and checks public.moveon_migrations, rejects modified SQL and commits pending files together.
Run the rollback verification suite first on an empty development branch. Its fixtures expect an empty schema and fresh sequences.

## Verify migrations on Neon

Choose an **empty development branch** without a moveon schema. Check the branch name in Neon first. A connection string alone does not prove the branch is for development. Use the direct endpoint, without the pooler, and a database user allowed to create a schema. Put NEON_DEV_DATABASE_URL in backend/.env.local (ignored by Git) or set it in the environment. Never use a VITE_ prefix or commit the value.

```sh
npm --prefix backend run test:neon
```

The command requires the variable, checks the direct Neon hostname and connects with TLS certificate verification. It does not fall back to PGlite or leave tables behind. An existing moveon schema causes a failure instead of a reset. Production migration deployment is separate. Use the pooled endpoint for future Lambda runtime connections.

## SQL review and manual checks

1. Read [001_listings.sql](migrations/001_listings.sql) for domains, owner and vehicle fields, exact paise, consent versions, private upload sessions, files, audit records and notification tracking. Read [002_workflow.sql](migrations/002_workflow.sql) for the state graph, triggers and public view.
2. Review [the fixture](tests/fixture.mjs) against the form. The owner and listing have independent IDs. Identical contacts remain separate. The database reference is display-only. The idempotency constraint protects listing creation. The later API must return the existing result for a legitimate retry.
3. Run the local suite. Inspect the 64 transition combinations and the paths for rejection, correction and publication in [verify.mjs](tests/verify.mjs). A submitted listing is private. Only explicit review, approval and pricing permit publication. Changing an owner rate flags recheck and leaves the last customer price in place.
4. For interactive SQL inspection on a clean scratch database, start a transaction, apply both SQL files in order and run the queries below in the same connection. Roll back when finished. The test suite already performs the fixture inserts and negative cases automatically.

```sql
SELECT old_state, new_state
FROM unnest(enum_range(NULL::moveon.status)) AS a(old_state)
CROSS JOIN unnest(enum_range(NULL::moveon.status)) AS b(new_state)
WHERE moveon.allowed_transition(old_state, new_state);
-- Expect 15 permitted transitions.
SELECT pg_get_viewdef('moveon.published_vehicles'::regclass, true);
SELECT * FROM moveon.published_vehicles;
-- Expect no rows on a fresh database.
```

## Boundary for later phases

- Normalized submissions use owner, vehicle, rates, photos, documents and consents as shown in the fixture. Shared validation expects normalized phones, integer paise and a supported-location predicate. It checks upload metadata. The backend signature check takes a trusted prefix and length from storage. Phase 2 must verify actual objects, decode images, strip metadata, resize and bind only verified files to a valid session. Never trust a client-supplied verification flag.
- Create an owner, listing, rates and all four consent records in a single transaction. Policy versions must come from the server. Array values for the preferred periods can be bound using a text[] to moveon.period[] cast. Use explicit field mappings instead of inserting raw request objects. Validate photo count, cover, location, conditional requirements and consent checks before persisting.
- Call moveon.transition(listing_id, target, cognito_sub, reason) only from a trusted service. Owner resubmission uses a null admin ID after token validation. The database checks transitions and attribution, not caller identity. Cognito, role grants, pricing calculations and API authorization are Phase 4. Do not expose base tables. Only reviewed public text, approved photo keys and customer prices belong in the public API.
- Phase 5 must check eligibility and record the admin confirmation before deleting objects. The audit guard alone does not perform deletion. No booking state is inferred.
- This phase leaves the existing mock frontend untouched. Before production, replace all mock public reads and fallback vehicles with published-only data and empty states.
