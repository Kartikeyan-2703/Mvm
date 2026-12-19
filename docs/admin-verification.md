# Moveon Motors Admin Dashboard — Verification Report

## Finance follow-up on fix/admin-finance-guards

- `backend/tests/dashboard.test.mjs` uses the migrated local database to exercise booking and finance writes. It covers pre-confirmation payments, read-only cancellation limits, exact repeats, retry after a replacement, direct collection and manual cancellation settlement. A separate adapter test checks transaction rollback and queuing.
- `backend/tests/rentals.mjs` checks that pricing permission alone cannot read owner rates or change prices. Booking money changes require finance and recordFinance. Listing price changes require finance and pricing.
- For a ₹10,000 direct collection against an ₹8,000 owner share, the expected owner payout is zero. Recording a ₹2,000 owner remittance clears the receivable. Customer collections remain ₹10,000. For named recipients or refund payers, choose the responsible party in the transaction form.
- Ordinary payouts still require completion. A separate manual cancellation settlement can record an agreed owner share only after the customer balance, deposit and dispute are clear.
- Live database and policy checks remain in [pending setup](pending-setup.md).

## Original baseline

Verified on branch `finish/admin-dashboard` against the full 561-line specification in `docs/moveon-admin-dashboard-requirements.md`, user architectural decisions, and local end-to-end tests.

---

## Automated Verification Summary

| Check | Command | Result |
| --- | --- | --- |
| Backend & API suite | `npm test --prefix backend` | `86` pass, `0` fail, `0` skipped |
| Playwright E2E suite | `npm run test:e2e` | `4` pass, `0` fail (isolated temp DB, uploads dir, and port `5176`) |
| TypeScript check | `npx tsc --noEmit` | `0` errors |
| Linter (`oxlint`) | `npm run lint` | `0` warnings, `0` errors (`106` files) |
| Production build | `npm run build` | Passed cleanly |

**Test Coverage Breakdown (`backend/package.json` `test` script):**
- `backend/tests/phase1.test.mjs` — SQL migrations `001`–`009` idempotency, state machine transitions (64 state pairs), rate/pricing guards, photo/document privacy triggers.
- `backend/tests/phase2.test.mjs` — Upload session throttling, presign/PUT/verify integrity, EXIF GPS stripping, Turnstile fail-closed, concurrent submissions, admin auth & concurrent edit conflicts (`testAdmin`).
- `backend/tests/phase5.test.mjs` — Correction links, rate-only updates, document deletion guard, retention cleanup, plus embedded `rentals.mjs` comprehensive suite (all permission boundaries, Decision 4 rules, booking concurrency, ledger math, refunds, reversals, payouts, calendar blocks, dashboard reports, notifications, CSV exports).
- `backend/tests/dashboard.test.mjs` — Section 12 worked example math, direct-to-owner collection, discounts, IST derived labels, deletion guards, active vs accepting cities, visible vs hidden equipment options.
- `backend/tests/dashboard-completion.test.mjs` — Decision 3 city enforcement, `MOV-ENQ-000001` sequence & legacy hex enquiries, workflow transitions (`draft` → `awaiting_confirmation` → `confirmed`), agreement exemption, overdue conflict alert, duplicate owner/customer linking, price snapshots, repeated transaction reference warning vs confirmation, concurrent same-key payment double-click idempotency, discounts, commission override, partial deposit refund, reversal, cancellation after payment, early return, duplicate payout prevention, public listing preview allowlist & `next_available_date` calculation, max rental duration block & `finance` admin override with reason, standalone `runReminders()` concurrency idempotency, exact `Average approval time` & `Enquiry conversion rate` calculations, full dashboard metric click-through count parity (zero skips), position-sorted & grouped option labels, all 10 notification type templates/recipients, and dynamic `fileMB` limits on admin/owner uploads and rental evidence.
- `e2e/admin.spec.ts` (with isolated `e2e/server.mjs` & `playwright.config.ts`) — End-to-end headless Chrome tests against a disposable temporary PGlite DB, temporary uploads folder, and port `5176`:
  1. Owner submits listing with custom grouped equipment and max duration → Admin approves, prices (`25%`), and publishes → Public `/browse` and `/vehicles/:id` hide owner details & compute next available date.
  2. Full rental & Section 12 finance flow (`₹8,000` owner, `25%` commission = `₹2,000`, `₹1,000` Moveon delivery charge, `₹5,000` deposit, no tax, `₹4,000` advance → customer total `₹11,000`, balance `₹7,000`, payout `₹8,000`), handover, return, deposit refund, and payout.
  3. Secondary Admin without `finance` never sees owner amounts or commission on screen or in any `/api/admin/` JSON response.
  4. Main admin sections (`Dashboard`, `Vehicle Listings`, `Customer Enquiries`, `Bookings`, `Owners`, `Customers`, `Availability Calendar`, `Notifications`, `Settings`) render cleanly at `375 px` mobile width with `0` horizontal overflow and `0` page errors.

---

## Requirements Matrix (Sections 4 to 19)

### Section 4 — Dashboard Overview & Navigation
- **Sidebar tabs & order preserved (`Dashboard`, `Vehicle Listings`, `Customer Enquiries`, `Bookings`, `Owners`, `Customers`, `Payments & Finance`, `Availability Calendar`, `Categories & Equipment`, `Locations / Cities`, `Website Content`, `Notifications`, `Admin Users & Roles`, `Settings`):** Verified in `frontend/src/services/operations.ts`, `frontend/src/pages/AdminDashboardPage.tsx`, and live Playwright DOM snapshot.
- **Role-based navigation filtering & preserved per-tab filters:** Verified in `frontend/src/pages/AdminDashboardPage.tsx` and `frontend/src/components/Operations.tsx` (`savedFilters`, `initialFilters`, `onFiltersChange`).
- **Clickable metrics open matching section with matching filters & exact total:** Verified in `backend/operations.mjs` (`reports()` `target` + `filtered()` flags), `frontend/src/components/Operations.tsx`, and `backend/tests/dashboard-completion.test.mjs` (`dash.metrics` loop parity assertion).
- **Unread enquiry & notification counts + quick actions (`Add vehicle`, `Review submissions`, `Create booking`, `Record payment`):** Verified in `frontend/src/pages/AdminDashboardPage.tsx` (`useInbox`, `unreadNotices`) and `frontend/src/components/Operations.tsx`.

### Section 5 — Vehicle Listing Requests, Editing, Approval & Pricing
- **Vehicle tabs (`Listing requests`, `All Vehicles`, `Pending Approvals`, `Drafts`, `Needs Correction`, `Published`, `Rejected`, `Inactive`, `Featured Vehicles`, `Archived`) & default archive exclusion:** Verified in `frontend/src/pages/AdminDashboardPage.tsx`, `frontend/src/components/Operations.tsx` (`submitted,under_review`), `backend/operations.mjs` (`filtered()`), and `dashboard-completion.test.mjs`.
- **64-pair workflow state machine (`submitted`, `under_review`, `more_info_required`, `approved`, `published`, `inactive`, `rejected`, `archived`) & recheck flag:** Verified in `database/migrations/002_workflow.sql`, `backend/marketplace.mjs`, and `phase1.test.mjs`.
- **Pricing calculator (% or fixed, customer override, quote-required, owner rate snapshot & recheck):** Verified in `shared/pricing.ts`, `frontend/src/components/AdminRequests.tsx`, and `phase5.test.mjs`.
- **Photo approval, `↑`/`↓` reorder, Move to cover, unpublish clearing `featured`, & Public Listing Preview (omitting owner contact/docs/internal rates) + Public `next_available_date` when unavailable today:** Verified in `backend/marketplace.mjs` (`GET requests/:id/preview`, `GET /api/vehicles` `next_available_date`), `frontend/src/components/VehicleCard.tsx`, `frontend/src/pages/VehicleDetailsPage.tsx`, `frontend/src/components/AdminRequests.tsx`, `dashboard-completion.test.mjs`, and `e2e/admin.spec.ts` (Tests 1 & 2).
- **Optional maximum rental duration (`max_duration`, `max_unit`) per listing in owner form (`Fields.tsx`) and admin editor (`VehicleEditor.tsx`):** Verified in `shared/listingValidation.ts`, `backend/rentals.mjs`, `dashboard-completion.test.mjs`, and `e2e/admin.spec.ts`.
- **Admin draft & full registration (`Drafts`) + Mark unavailable (`Calendar` shortcut):** Verified in `frontend/src/components/Operations.tsx` and `backend/operations.mjs`.

### Section 6 — Enquiries Management
- **`MOV-ENQ-000001` sequence references + backwards-compatible legacy `MOV-ENQ-<HEX>`:** Verified in `database/migrations/009_dashboard_completion.sql`, `backend/enquiries.mjs`, and `dashboard-completion.test.mjs`.
- **Duplicate/honeypot/rate-limit/Turnstile guards & city enforcement (Decision 3):** Verified in `shared/enquiries.ts`, `backend/enquiries.mjs`, `backend/api.mjs`, `frontend/src/components/EnquiryForm.tsx`, `frontend/src/pages/ContactPage.tsx`, `frontend/src/pages/RentForEventsPage.tsx`, and `dashboard-completion.test.mjs`.
- **All statuses (`new`, `contacted`, `awaiting_owner_response`, `availability_confirmed`, `cancelled`, `closed`, `converted`), reopen with reason, staff assignment, owner contact actions (`Call`/`WhatsApp`/`Email` owner & customer), follow-up history, Convert to Booking:** Verified in `database/migrations/008_enquiry_statuses.sql`, `backend/operations.mjs`, `frontend/src/components/Operations.tsx`, and `rentals.mjs`.

### Section 7 — Vehicle Owners Management
- **Owner profiles (`full_name`, `owner_type`, `verification`, `account`, linked vehicles count, contact history, finance totals for finance admins):** Verified in `backend/operations.mjs` and `frontend/src/components/Operations.tsx`.
- **Duplicate owner detection (`mobile`/`email`) and linking (`linked_to`):** Verified in `database/migrations/009_dashboard_completion.sql`, `backend/operations.mjs`, `frontend/src/services/operations.ts`, and `dashboard-completion.test.mjs`.
- **Deactivation guard warning for live vehicles / open bookings + mandatory reason:** Verified in `backend/operations.mjs` and `rentals.mjs`.

### Section 8 — Customers Directory
- **Customer CRUD, status tracking (`active`, `restricted`, `inactive`), duplicate detection & linking (`linked_to`), consolidated booking/enquiry history across linked profiles:** Verified in `backend/operations.mjs` (`_linkedCustomers` cluster filter) and `dashboard-completion.test.mjs`.

### Section 9 & Section 10 — Availability Calendar & Bookings Management
- **Server-enforced `reserved_days` advisory/row locking (`FOR NO KEY UPDATE`) preventing double-booking across concurrent requests & manual blocks:** Verified in `backend/rentals.mjs`, `rentals.mjs`, and `neon-concurrency.test.mjs`.
- **Calendar Day / Week / Month views with distinct block colors (`Confirmed`, `Active rental`, `Temporary hold`, `Tentative enquiry`, `Owner block`, `Maintenance`, `Inspection`) + live overdue-conflict alert banner:** Verified in `frontend/src/components/AvailabilityCalendar.tsx`, `backend/operations.mjs`, and Playwright `admin-calendar.png`.
- **Hold expiry (`holdMinutes`, automatic expiry on read/reserve), `Mark unavailable` from Fleet:** Verified in `backend/rentals.mjs`, `frontend/src/components/Operations.tsx`, and `rentals.mjs`.
- **Full booking lifecycle (`draft`, `awaiting_confirmation`, `confirmed`, `active`, `completed`, `cancelled`), `agreement` signed file or `not_required` exemption, handover/return evidence & condition checks, early return flag (`early`), overdue return blocking & next-booking `overdueConflict`, extensions with frozen price snapshot, listing maximum rental duration enforcement (overridable only by `finance` admins with confirmation & reason), booking & financial summary card + Print/save PDF:** Verified in `database/migrations/009_dashboard_completion.sql`, `backend/rentals.mjs`, `backend/operations.mjs`, `frontend/src/components/Operations.tsx`, `frontend/src/components/OperationForm.tsx`, `dashboard-completion.test.mjs`, and `e2e/admin.spec.ts` (Test 2).

### Section 11 & Section 12 — Payments, Ledger Math, Deposits, Payouts & Commission
- **Integer paise arithmetic & server-authoritative pricing (`unitPrice`, `unitOwner`, `days`, `rent`, `owner`, `commission`, `advance`, `tax`):** Verified in `backend/rentals.mjs`, `dashboard.test.mjs`, and `rentals.mjs`.
- **Ledger transaction types (`advance`, `balance`, `additional`, `deposit`, `charge`, `discount`, `deduction`, `deposit_refund`, `refund`, `payout`, `reversal`, `commission`, `owner_adjustment`) & statuses (`pending`, `received`, `failed`, `processing`, `paid`, `on_hold`, `refunded`, `posted`):** Verified in `backend/rentals.mjs`, `frontend/src/services/operations.ts`, `frontend/src/components/OperationForm.tsx`, and `dashboard-completion.test.mjs`.
- **Repeated transaction reference warns (`409`) and allows confirmation (`confirm: true`), while idempotency keys (`moveon.commands`) prevent accidental double-click duplicates:** Verified in `backend/rentals.mjs`, `backend/operations.mjs`, `rentals.mjs`, and `dashboard-completion.test.mjs`.
- **Negative commission override guard requiring Super Admin + confirmation + reason, partial refunds capped by unreversed original amount, payout eligibility & over-payable guard:** Verified in `backend/rentals.mjs`, `rentals.mjs`, and `dashboard-completion.test.mjs`.

### Section 13 & Section 14 — Categories/Equipment, Locations/Cities & Website Content
- **Dynamic active/visible Categories & Equipment (`options`) sorted by `position` with customizable display `label` and admin-assigned equipment group headings surfaced in Admin, Listing Wizard (`Fields.tsx`), Homepage, and Browse Rentals:** Verified in `backend/operations.mjs`, `backend/directory.mjs`, `frontend/src/pages/HomePage.tsx`, `frontend/src/pages/BrowseRentalsPage.tsx`, `frontend/src/components/listing/Fields.tsx`, `dashboard.test.mjs`, `dashboard-completion.test.mjs`, and `e2e/admin.spec.ts` (Test 1).
- **Locations / Cities active vs `accepts` split + Managed Indian States dropdown (`INDIAN_STATES`) + impact confirmation (`409`) when deactivating/renaming with active listings/bookings:** Verified in `backend/operations.mjs`, `frontend/src/services/operations.ts`, `frontend/src/components/OperationForm.tsx`, `dashboard.test.mjs`, and `dashboard-completion.test.mjs`.
- **Website Content (`Homepage`, `How It Works`, `FAQ`, `Contact`, `Terms & Conditions`, `Privacy Policy`) draft/publish workflow, formatted `question | answer` FAQ rendering & Section Draft Preview:** Verified in `backend/operations.mjs`, `frontend/src/components/Operations.tsx`, `frontend/src/pages/ListVehiclePage.tsx`, and `frontend/src/pages/ContactPage.tsx`.

### Section 15, 16, 17, 18 & 19 — Staff Permissions, Notifications, Settings, Reports & Security
- **Granular permissions (`dashboard`, `vehicles`, `enquiries`, `bookings`, `owners`, `customers`, `finance`, `calendar`, `options`, `locations`, `content`, `notifications`, `settings`, `documents`, `export`, `approve`, `pricing`, `deleteDocuments`, `recordFinance`, `manageStaff`, plus Super Admin `staff`/`activity`):** Verified in `backend/operations.mjs`, `backend/marketplace.mjs`, and all 21 permission subtests in `rentals.mjs`.
- **Decision 4 rules for Secondary Admin without `finance` (auto-calculated price/deposit only on create/edit/confirm, no fee/refund cancel with zero payments, full omission of `owner`, `unitOwner`, `commission`, `rule`, `payable`, `payout` in API and UI):** Verified in `backend/rentals.mjs`, `backend/operations.mjs`, `frontend/src/components/Operations.tsx`, and `rentals.mjs`.
- **Notifications (excluding view/export noise, unread per-admin tracking + sidebar badge, configurable per-notification-type recipients & templates across all 10 types, retry on local mail log, plus standalone schedulable CLI `backend/reminders.mjs` / `npm --prefix backend run reminders` with advisory lock deduplication):** Verified in `backend/operations.mjs`, `backend/reminders.mjs`, `frontend/src/components/OperationForm.tsx`, `frontend/src/pages/AdminDashboardPage.tsx`, and `dashboard-completion.test.mjs`.
- **Settings opens directly on click; validates limits (`minPhotos`, `maxPhotos`, `fileMB`, `monthDays`, `linkDays`, commissions) & enforces `fileMB` dynamically across owner uploads, admin photos/documents, and rental evidence forms/endpoints:** Verified in `backend/operations.mjs`, `backend/rentals.mjs`, `backend/uploads.mjs`, `frontend/src/components/Operations.tsx`, `frontend/src/components/OperationForm.tsx`, `frontend/src/components/listing/Uploads.tsx`, `frontend/src/components/VehicleEditor.tsx`, and `dashboard-completion.test.mjs`.
- **Reports & Exports (date/city filters, `groupBy` breakdowns, `Average approval time`, `Enquiry conversion rate`, CSV formula-injection neutralization + `Export CSV` audit log):** Verified in `backend/operations.mjs`, `frontend/src/services/operations.ts`, `rentals.mjs`, and `dashboard-completion.test.mjs`.
- **Security & Privacy (httpOnly cookies, server validation, sandboxed CSP document/evidence headers, short-lived single-admin file tokens, strict public allowlist, immutable audit trigger):** Verified in `backend/admin-auth.mjs`, `backend/api.mjs`, `database/migrations/007_operations.sql`, `phase2.test.mjs`, and `phase5.test.mjs`.

---

## Section 20 End-to-End Acceptance Checklist

- [x] **Local database migrations (`001`–`009`)** apply cleanly and idempotently without modifying `001`–`008`.
- [x] **Super Admin & Secondary Admin auth + granular RBAC** enforced server-side on every endpoint and action, including Decision 4 non-finance restrictions.
- [x] **Dashboard metrics & KPIs** accurately compute totals, `Average approval time`, and `Enquiry conversion rate`, and click-throughs open the target section with matching filters and exact count.
- [x] **Listing lifecycle (`Listing requests`, `All Vehicles`, `Pending Approvals`, `Drafts`, `Needs Correction`, `Published`, `Rejected`, `Inactive`, `Featured Vehicles`, `Archived`)** filters accurately; unpublishing clears featured order; photo approve/reorder/cover and public listing preview work without exposing owner info/rates.
- [x] **Enquiries (`MOV-ENQ-000001` + legacy hex)** enforce managed cities (with Contact `"Other / not listed"`), support all statuses, reopen reason, staff assignment, owner contact actions, and conversion to booking.
- [x] **Owners & Customers** support duplicate matching (`linked_to`), linked history queries, and protected deactivation when listings/bookings exist.
- [x] **Availability Calendar & Bookings** enforce double-booking prevention with `reserved_days`, display distinct block colors, support `draft` → `awaiting_confirmation` → `confirmed` → `active` → `completed` / `cancelled`, agreement exemption (`not_required`), overdue return alerts (`overdueConflict`), early returns, frozen price snapshots, and printable **Booking & Financial Summary**.
- [x] **Finance Ledger** enforces paise math, repeated reference warning + confirm, double-click idempotency, discounts, partial refunds, reversals, commission overrides, cancellation after payment, and payout eligibility guards.
- [x] **Categories, Equipment, Locations, Content, Notifications & Settings** support display labels, position sorting, grouped owner equipment, Indian states dropdown, formatted FAQ preview, per-type notification templates/recipients across all 10 types, unread badge, schedulable reminders CLI (`backend/reminders.mjs`), and direct Settings access with enforced `fileMB`.
- [x] **Playwright End-to-End & Mobile (`375 px`) Verification** passes against an isolated temporary PGlite database, isolated temporary uploads directory, and port `5176` covering owner onboarding → public listing, full Section 12 finance & payout ledger lifecycle, Secondary Admin API/UI omission, and zero horizontal overflow at `375 px`.
- [ ] **Production External Accounts (Blocked / Deferred Locally per Local-Only Constraint):** Neon PostgreSQL branch deployment, AWS Cognito/IAM auth swap, Amazon S3 bucket presign/storage adapter, live Cloudflare Turnstile sitekey/secret, transactional email (SES/SMTP), `monthDays = 30` confirmation, and automated personal-data erasure tool remain documented in `docs/pending-setup.md` for production cutover.

---

## Visual Verification (Playwright Local Preview & E2E)

Automated end-to-end suite (`npm run test:e2e`, `e2e/admin.spec.ts`) executes against an isolated server (`127.0.0.1:5176` + disposable `os.tmpdir()` database & uploads directory) covering full owner/public/finance/permission flows and `375 px` viewport overflow checks across all main admin screens with `0` page errors. Interactive inspection screenshots were also captured on `127.0.0.1:5175` with **0 React/JS runtime console errors** (only expected unauthenticated `401` on initial `/api/admin/me` probe before login and `favicon.ico` `404`):
- Dashboard with KPIs & clickable metrics (`admin-dashboard.png`)
- Booking detail with **Booking & Financial Summary**, Vehicle title, Schedule, Customer Rent & Deposit, Paid/Balance, Commission/Payable, Payout/Deposit Held, and Print action (`admin-booking-summary.png`)
- Month Availability Calendar showing distinct colors (`Confirmed` emerald, `Maintenance` red, `Hold` warm orange, `Today` badge, legend pills) (`admin-calendar.png`)
- Vehicle detail with `↑`/`↓` photo reorder buttons and inline **Public listing preview** card (`admin-vehicle-preview.png`)
- Settings direct view & Edit form with expanded **Per-notification type templates and recipients** (`admin-settings.png`, `admin-settings-edit.png`)
- Notifications inbox showing Section 16 events & unread counter (`admin-notifications.png`)
- Public `/` and `/contact` routes verified rendering cleanly with `0` console errors.

---

## Manual Verification Guide (To Check by Hand)
1. Start local dev environment: `npm run dev:local`, copy the one-time printed code, and sign in at `/admin` using username `review`.
2. Verify **Print / save PDF** output layout (`window.print()`) on a Booking detail page (`Bookings` → open any record → `Print / save PDF`).
3. Confirm **`monthDays: 30`** monthly calculation rule with Moveon stakeholders (see `docs/pending-setup.md`).
4. Before production deployment, complete items 1–6 in `docs/pending-setup.md` and run `backend/tests/neon-concurrency.test.mjs` against a disposable `NEON_DEV_DATABASE_URL`.
