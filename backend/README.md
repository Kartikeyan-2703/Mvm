# Moveon listing development

**Verify migrations on Neon — pending.** See [pending setup](../docs/pending-setup.md). Submission, admin review and the published catalogue run locally. No cloud infrastructure is deployed.

## Run on Windows

Use Node 24.13 or later. On a fresh checkout, install dependencies in both packages with `npm.cmd ci` and `npm.cmd --prefix backend ci`. From the repository root start both servers with one command.

```powershell
npm.cmd run dev:local
```

Open [List Your Vehicle](http://127.0.0.1:5174/list-vehicle). Stop with Ctrl+C. Port 5174 is reserved for this workflow. The usual Vite server on 5173 and production builds have no local submission adapter. Only run one process against the persistent database at a time.

Use sample data. The browser loads Cloudflare's [public Turnstile test widget](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) for the upload session and again at final submission. Both calls require internet access. Only the challenge response goes to Siteverify with the test credential. No Cloudflare account or environment file is required. Offline verification fails closed. The automated HTTP suite substitutes the verification transport and tests replay separately.

Startup migrates `backend/.pglite` and prints aggregate counts. Files stay in `backend/.storage/private`. Approved photos are copied to the separate published folder. Both folders are ignored by Git. Private documents require an authenticated admin and a five-minute link.

### Local API

1. POST `/api/upload-sessions` with a fresh Turnstile response for a one-hour bearer session. Only the hash is stored.
2. POST `/api/uploads/presign` with the bearer and kind, display name, type and byte count. The response contains an upload ID and a five-minute one-use PUT capability. PUT the file to that URL with matching type and length.
3. POST `/api/uploads/verify` with the bearer and upload ID. The server checks stored bytes, parses PDFs and decodes images. Photos are processed one at a time into JPEGs at most 1920 pixels per side. Verified photos retain no raw source. Each final document keeps its original format.
4. POST `/api/listings` with the bearer, a UUID in the Idempotency-Key header, the normalized form in data and a fresh Turnstile response. A retry with the same session, key and data returns the existing reference. The server records local draft consent versions. Rejected validation rolls back the transaction.

The local server limits requests per client address per minute to 10 session starts, 12 final submissions and 60 each for presign, PUT and verification. These counters reset on restart. An expired session requires a reload and fresh file selection. Draft answers persist in this browser until successful submission. Use the complete test suite below for isolated database and API checks.

Read [the decisions](../docs/list-your-vehicle-decisions.md) and [the full specification](../docs/list-your-vehicle-spec.md). Use Node 24 and run these commands at the repository root.

```sh
npm --prefix backend ci
npm --prefix backend test
```

The default tests ignore Neon credentials. The Phase 1 suite uses fresh in-memory PGlite, loads the sorted PostgreSQL migrations from disk and rolls back the verification transaction. Phase 2 reopens a separate disk database and storage in a temporary test folder. Nothing is seeded in the application.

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

1. Read [001_listings.sql](../database/migrations/001_listings.sql) for the data model, [002_workflow.sql](../database/migrations/002_workflow.sql) for workflow triggers and [003_uploads.sql](../database/migrations/003_uploads.sql) for temporary upload slots and request hashes.
2. Review [the fixture](tests/fixture.mjs) against the form. The owner and listing have independent IDs. Identical contacts remain separate. The database reference is display-only. The idempotency constraint protects listing creation. The later API must return the existing result for a legitimate retry.
3. Run the local suite. Inspect the 64 transition combinations and the paths for rejection, correction and publication in [verify.mjs](tests/verify.mjs). A submitted listing is private. Only explicit review, approval and pricing permit publication. Changing an owner rate flags recheck and leaves the last customer price in place.
4. For interactive SQL inspection on a clean scratch database, start a transaction, apply the SQL files in order and run the queries below in the same connection. Roll back when finished.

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

- The [API tests](tests/phase2.test.mjs) show how verified upload IDs extend the validation fixture. The server checks upload metadata against stored files and binds selected files, owner, listing, rates and all four consent records in one transaction.
- Call moveon.transition(listing_id, target, cognito_sub, reason) only from a trusted service. Owner resubmission uses a null admin ID after token validation. The database checks transitions and attribution, not caller identity. Replace the development identity adapter with verified Cognito identities before deployment. Do not expose base tables. Only reviewed public text, approved photo keys and customer prices belong in the public API.
- The document deletion API must check eligibility and record the admin confirmation before deleting objects. The audit guard alone does not perform deletion. No booking state is inferred.
- Production displays empty rental states until a published-only service is connected. Development marketplace examples are separate from private listing submissions.

## Local listing review

Run `npm run dev:local` at the repository root. Use http://127.0.0.1:5174/list-vehicle to submit test data and /admin to review it. Enter a local name (2–32 letters, digits, underscores or hyphens) and the temporary code printed in the terminal. Keep that code private. Restarting invalidates admin sessions and document links. Listings and unexpired owner edit links persist. Use a private window and a different name to test conflicts.

Open a request, start review and select the photos to approve. Inspect each document and check the text and photos for private information. Approve, save pricing and publish. Only photos selected at publication are copied. Check /browse and the vehicle page. Deactivate or archive and refresh the public page. Customer Enquiries opens the local inbox. Use synthetic data only.

## Local corrections and retention

Run `npm run dev:local`. In /admin open a submitted request, start review, enter a reason and choose **Request more information**. Copy the private URL or the complete WhatsApp text while it is visible. The local address works only on this computer. Paste in another browser profile for testing. Nothing is sent automatically. Treat the link like a password.

Use **Create replacement link** to revoke a previous link. The owner reviews prefilled answers, edits details, replaces files as needed and accepts the declarations again. See **Notes & history** for changed fields and **Listing requests** for the new notification. Owner rates can be corrected. Admin pricing stays locked. If the owner corrects a shared contact record, review the potential owner match again.

For a rejected or archived request, confirm **No rental deal is open** before deleting documents. This permanently removes current and superseded document files. Metadata and the confirmation stay in the audit trail. Once revoked, documents are inaccessible. A failed storage removal stays queued for retry at local startup.

Stop the local server and any other process using the PGlite directory. From the repository root run `npm --prefix backend run cleanup`. It removes raw and processed files for expired, unattached upload sessions older than 48 hours. Submitted sessions and their files are excluded regardless of status. Run again to confirm zero remaining eligible slots.

## Enquiries and rate review

Use sample contact details at /contact, /events and on a published vehicle. A successful submission returns a MOV-ENQ reference. Search for it in Customer Enquiries in /admin. Open the record, change its status, add an internal note and refresh. A second admin working on an older revision should be asked to reload. A receipt does not book a vehicle.

On an approved, published or inactive request, choose **Create rate correction link**. Copy the private URL into a separate browser profile and change an existing rate. Verify the notification, audit trail and review flag. The public price changes only after **Save pricing**. Check /policies for draft terms and privacy notices.

The optional foundation.sam.json file describes an AWS budget notification, a software MFA admin pool, two private buckets and photo delivery through CloudFront. Required parameters are BudgetUSD, BillingEmail and FrontendOrigin. The billing email alert threshold is 80% of the supplied monthly budget. No application endpoint is included. Never deploy the local server or test adapters.
