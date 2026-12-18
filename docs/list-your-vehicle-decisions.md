# Moveon listing decisions

These ten decisions override the build brief, which overrides [the specification](list-your-vehicle-spec.md). The subsequent Phase 1 database decision below supersedes point 10 for local verification.

1. Backend: create it in this repo under backend/. No separate backend, Neon schema or admin auth exists.
2. Admin auth: AWS Cognito, admins only, self sign-up disabled, MFA on. Verify the token on the server for every admin endpoint. Build it at the start of Phase 4. Until then, no admin endpoint may be deployed. Store the Cognito user ID as the admin ID in history and audit tables.
3. Storage: S3. One private bucket for all uploads and a separate one for published photos, served through CloudFront. Both buckets block public access.
4. There is no bookings table, so the system can't know if a rental deal is open. For now, "Delete documents" needs the listing to be archived or rejected, plus an admin confirming "No rental deal is open". Log who confirmed.
5. Resize photos and strip EXIF one at a time in the verify step, not all at publish. Publishing only copies the finished files.
6. Turnstile tokens are single-use and expire quickly. Verify one when the upload session starts and a fresh one at final submission. Presign and verify calls must require a valid upload session.
7. Add the missing endpoints: create upload session, and list / mark-read admin notifications.
8. Use Neon's pooled connection string for Lambda and the direct one for migrations.
9. Never show mock vehicles in production. Keep them as development seed data and add a proper empty state to Home and Browse.
10. Everything must run locally first, using a Neon dev branch. Define AWS resources as code (AWS SAM). Do not create or deploy any AWS resource without asking me.

## Phase 1 database amendment

Use PGlite as a development dependency for local tests only. Run the real PostgreSQL migrations, without extensions. Keep connection selection in one module. Use NEON_DEV_DATABASE_URL for the direct Neon development connection. Verify migrations on Neon remains pending until that run passes.

## Local work from Phase 2 onward

These rules supersede the earlier setup and sequencing instructions.

- Build and run locally. Do not ask for Neon, AWS, Cognito or Cloudflare accounts or credentials. Use persistent PGlite and separate private and published local storage directories. Use the official public Turnstile test keys for development.
- Keep database, storage, admin login and Turnstile behind small adapters so real services can replace them without rewriting features. Admin login begins in Phase 4. No admin API is available before then.
- Refuse to start local adapters in production. Production must never display mock data or fake success.
- Keep [pending setup](pending-setup.md) current with every real-service check outstanding. Phase 1 remains open until Neon verification passes.
- Continue across phases under the latest instruction. Commit only after tests pass. Never commit environment files or credentials.

## Release boundaries

Phase 1 covers database migrations, status rules and validation. Phase 2 adds upload sessions, verification and submission. Phase 3 builds the six-step form. Phase 4 starts with Cognito before admin review, notifications, pricing, publishing and public data integration. Phase 5 covers private edit links, document deletion and abandoned uploads.

## Open decisions

[TO CONFIRM WITH MOVEON] Eligibility of individuals, businesses and leased vehicles, authorization, document requirements by category (currently optional), listing fees, payout terms, commission calculation basis and rounding, deposit of zero, taxes, delivery and pickup responsibility, permits and insurance, physical inspection policy, past availability dates and seasonal rules, notification process, publication timing, post-publication changes and who updates pricing and availability. FAQ answers, contact information and consent policy texts and versions require approval.

## Phase 4 local review

- Use server sessions and a random per-run local login code for development. Local names identify reviewers for testing only. Replace these with verified Cognito subject IDs before any deployment. Document links are tied to one session and expire in five minutes. Each successful view is audited.
- The admin selects processed photos before publishing. Withdrawing a listing revokes its public keys and removes the copies. Check the photos and text manually for identifying information.
- Add a fixed amount or percentage to the owner rate. Round percentage commissions half up to the nearest paise. A customer override takes precedence. Only event rates may be quoted on request. Confirm commercial rules before launch.

## Phase 5 local corrections

- The request action issues a 256-bit secret displayed once. Store only its SHA-256 digest. Revocation follows replacement or resubmission. The seven-day lifetime is 168 hours.
- The URL fragment carries the secret. Send it in a POST body. Keep request bodies and clipboard content private. Corrections bypass browser drafts and require fresh declarations. Owners can correct their own rates. Deposits, other charges, commission and customer prices remain locked. Correcting contact details creates a separate profile to protect other listings.
- Replaced files stay private. Document deletion includes prior versions and requires rejection or archival plus an attributed no-open-deal confirmation. The cleanup job handles expired unsubmitted sessions only.

## Integrated local workflow

- Owners can correct their rates on a more-information request. A separate rate-only link for approved, published or inactive listings permits corrections to existing periods. A changed rate requires admin review. The advertised price stays unchanged until pricing is saved.
- The authenticated dashboard shows listing requests and customer enquiries. Contact, event and vehicle forms save enquiries only. No message, booking, payment or payout is generated. Enquiries use the same local-only restrictions as listings.
- Identical normalized enquiries within five minutes reuse the existing reference. Each submission key is also checked for conflicting reuse. Follow-up status and notes are attributed to the signed-in admin.
- Use Moveon Motors for the business and Moveon for short labels. Unverified phone and mail links are omitted. The policy and FAQ copy describes the test workflow and requires business review before launch.
