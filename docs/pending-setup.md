# Listing setup still to verify

Everything below is pending. Continue local work without accounts or keys. Production listing submissions stay disabled until a real service is configured and verified.

## Phase 1 — PostgreSQL

- [ ] **Verify migrations on Neon** using `npm --prefix backend run test:neon` on an empty development branch with the direct endpoint. Verify permanent migration and repeat execution separately after the rollback suite.
- [ ] Verify roles and grants, backups and restores, connection pooling, transactions, concurrent retries and price recheck behavior against PostgreSQL. Keep the pooled runtime connection separate from the direct migration connection.

## Phase 2 — Uploads and submissions

- [ ] Verify the production frontend origin, HTTPS, server API configuration, rate limiting across instances, trusted client IP, redacted logs, and persistent idempotency on retries and timeouts. Check that builds exclude test adapters, demo data and simulated successes.
- [ ] Verify two separate live Cloudflare Turnstile challenges. Test replay, expiry, expected hostname and actions, and failure handling on the real deployment. The [official test widget](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) returns a constant dummy token.
- [ ] Review AWS SAM and obtain approval before provisioning. Test the Lambda image with Sharp, pooled Neon connections, function limits, secret handling and least-privilege IAM.
- [ ] Test S3 private and publication buckets with public access blocked, encryption and browser CORS. Verify short-lived direct PUTs, signed type and length, overwrite protection, server inspection, EXIF removal and image limits. Check private documents cannot be served by S3, CloudFront or the frontend.
- [ ] Verify production malware scanning and file processing failure recovery. Confirm document requirements, consent versions and commercial policies in [the decisions](list-your-vehicle-decisions.md) before accepting live data.

## Later phases

- [ ] Replace the local admin identity adapter. Verify Cognito MFA, disabled registration, server authorization on every admin operation and Cognito subject IDs in history. Check invalid tokens and notification read tracking. Verify session expiry, five-minute document links and the audit log with real identities.
- [ ] Verify approval and pricing gates, published-only catalogue responses and CloudFront delivery from the separate published bucket. Only reviewed, processed photos should be copied. Test immediate withdrawal, cache invalidation, orphan cleanup and concurrent updates on Neon. Review free text and photos for personal information before publication.

## Phase 5 real-service verification

- [ ] Test single-listing links on HTTPS, including WhatsApp fragment preservation, redacted logging, expiry, renewal races, resubmission and notifications on Neon.
- [ ] Verify Cognito attribution and S3 removal of replaced documents, object versions and retries. Confirm retention rules and policy text before live use.
- [ ] Verify the 48-hour job on staging storage, including incomplete uploads and exclusion of submitted listings. No scheduler was deployed.
- [ ] Confirm contact destinations before launch. Local enquiries persist. Verify all three real enquiry sources and admin follow-up before launch. Enquiries do not make bookings.

## Release checks

- [ ] Validate backend/foundation.sam.json with SAM and review the actual billing alert destination, budget and frontend origin. No resources have been provisioned.
- [ ] Implement and test the live service adapters, Lambda API and scheduled cleanup with isolated staging data. The current runtime is deliberately local. Check admin identity, access logs, Turnstile customer_enquiry checks and limits across instances.
- [ ] Verify Cloudflare hosting, domain, HTTPS, backup restore, error monitoring, billing alerts and live end-to-end tests before enabling real submissions.
- [ ] Confirm the business contact channels, naming, commercial rules, retention, consent versions, FAQs and final terms and privacy notices. The local draft must not be treated as approved policy.

## Admin operations rollout

- [ ] Verify migration 007, concurrent reservations, report performance and recovery on a Neon development branch.
- [ ] Test Cognito identity mapping, immediate permission revocation, private evidence access and audit logs in staging.
- [ ] Verify scheduled reminder checks, real email delivery, retry and recipient permissions. Local email is recorded as Not sent.
- [ ] Confirm rental periods, rounding, commission defaults, cancellation calculations and handover rules with Moveon before live use.

## Dashboard verification on Neon

- [ ] Verify migrations on Neon using `npm --prefix backend run test:neon` against a fresh development branch. The existing schema tests roll back.
- [ ] Verify concurrent confirmation with `npm --prefix backend run test:neon:concurrency`. Set NEON_DEV_DATABASE_URL in backend/.env.local to the direct URL of an empty, disposable Neon branch. This test refuses an existing moveon schema. It commits migrations and synthetic data so independent connections can see them. Discard the branch afterward. Do not use a shared or production database.
- [ ] Require distinct PostgreSQL backend IDs, both sessions blocked concurrently at the listing lock, one confirmation, one availability conflict and two reserved days belonging only to the winner. PGlite cannot supply this evidence.

See [the local audit](admin-verification.md) for the individual UI checks, split permissions and business decisions.

## Deferred Product & Business Confirmations

6. **Personal-Data Erasure / Removal Workflow:** An automated admin tool to anonymize or erase personal data upon verified deletion requests is intentionally deferred until customer/owner account authentication and retention policies are finalized.
7. **Monthly Pricing Basis (`monthDays = 30`):** Section 21 defines the 12 default settings; monthly unit calculations currently use a configurable `monthDays` setting (`30` days by default, editable in Settings between `28` and `31`). Confirm with Moveon business stakeholders whether fixed `30` days per rental month should remain the permanent rule.

## Admin finance follow-up

- [ ] Verify reminder transactions on a fresh Neon branch as part of `test:neon:concurrency`. Local adapter tests only verify transaction sequencing.
- [ ] Reconcile legacy payments recorded with personal names and no collector role against receipts before paying owners. The dashboard flags these entries and blocks settlement. Never infer the role from a name.
- [ ] Confirm the cancellation share policy with Moveon. The current manual settlement is capped at the agreed share after customer reconciliation, deposit clearance and dispute resolution. No automatic payment occurs.
