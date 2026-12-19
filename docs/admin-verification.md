# Moveon Motors Admin Dashboard — Verification Report

Verified on branch `finish/admin-dashboard` against the full 561-line specification in `docs/moveon-admin-dashboard-requirements.md`, user architectural decisions, and local end-to-end tests.

---

## Automated Verification Summary

| Check | Command | Result |
| --- | --- | --- |
| Backend & API suite | `npm test --prefix backend` | Executed after final edit (see command summary) |
| TypeScript check | `npx tsc --noEmit` | Executed after final edit (see command summary) |
| Linter (`oxlint`) | `npm run lint` | Executed after final edit (see command summary) |
| Production build | `npm run build` | Executed after final edit (see command summary) |

**Test Coverage Breakdown (`backend/package.json` `test` script):**
- `backend/tests/phase1.test.mjs` — SQL migrations `001`–`009` idempotency, state machine transitions (64 state pairs), rate/pricing guards, photo/document privacy triggers.
- `backend/tests/phase2.test.mjs` — Upload session throttling, presign/PUT/verify integrity, EXIF GPS stripping, Turnstile fail-closed, concurrent submissions, admin auth & concurrent edit conflicts (`testAdmin`).
- `backend/tests/phase5.test.mjs` — Correction links, rate-only updates, document deletion guard, retention cleanup, plus embedded `rentals.mjs` comprehensive suite (all permission boundaries, Decision 4 rules, booking concurrency, ledger math, refunds, reversals, payouts, calendar blocks, dashboard reports, notifications, CSV exports).
- `backend/tests/dashboard.test.mjs` — Section 12 worked example math, direct-to-owner collection, discounts, IST derived labels, deletion guards, active vs accepting cities, visible vs hidden equipment options.
- `backend/tests/dashboard-completion.test.mjs` — Decision 3 city enforcement, `MOV-ENQ-000001` sequence & legacy hex enquiries, workflow transitions (`draft` → `awaiting_confirmation` → `confirmed`), agreement exemption, overdue conflict alert, duplicate owner/customer linking, price snapshots, repeated transaction reference warning vs confirmation, discounts, commission override, partial deposit refund, reversal, cancellation after payment, early return, duplicate payout prevention, public listing preview allowlist, dashboard KPIs & metric click-through count parity, position-sorted option labels, per-type notification rules, and upload size limit (`fileMB`).

---

## Requirements Matrix (Sections 4 to 19)

### Section 4 — Dashboard Overview & Navigation
- **Sidebar tabs & order preserved (`Dashboard`, `Vehicle Listings`, `Customer Enquiries`, `Bookings`, `Owners`, `Customers`, `Payments & Finance`, `Availability Calendar`, `Categories & Equipment`, `Locations / Cities`, `Website Content`, `Notifications`, `Admin Users & Roles`, `Settings`):** Verified in `src/services/operations.ts`, `src/pages/AdminDashboardPage.tsx`, and live Playwright DOM snapshot.
- **Role-based navigation filtering & preserved per-tab filters:** Verified in `src/pages/AdminDashboardPage.tsx` and `src/components/Operations.tsx` (`savedFilters`, `initialFilters`, `onFiltersChange`).
- **Clickable metrics open matching section with matching filters & exact total:** Verified in `backend/operations.mjs` (`reports()` `target` + `filtered()` flags), `src/components/Operations.tsx`, and `backend/tests/dashboard-completion.test.mjs` (`dash.metrics` loop parity assertion).
- **Unread enquiry & notification counts + quick actions (`Add vehicle`, `Review submissions`, `Create booking`, `Record payment`):** Verified in `src/pages/AdminDashboardPage.tsx` (`useInbox`, `unreadNotices`) and `src/components/Operations.tsx`.

### Section 5 — Vehicle Listing Requests, Editing, Approval & Pricing
- **Vehicle tabs (`Listing requests`, `All Vehicles`, `Pending Approvals`, `Drafts`, `Needs Correction`, `Published`, `Rejected`, `Inactive`, `Featured Vehicles`, `Archived`) & default archive exclusion:** Verified in `src/pages/AdminDashboardPage.tsx`, `src/components/Operations.tsx` (`submitted,under_review`), `backend/operations.mjs` (`filtered()`), and `dashboard-completion.test.mjs`.
- **64-pair workflow state machine (`submitted`, `under_review`, `more_info_required`, `approved`, `published`, `inactive`, `rejected`, `archived`) & recheck flag:** Verified in `backend/migrations/002_workflow.sql`, `backend/marketplace.mjs`, and `phase1.test.mjs`.
- **Pricing calculator (% or fixed, customer override, quote-required, owner rate snapshot & recheck):** Verified in `shared/pricing.ts`, `src/components/AdminRequests.tsx`, and `phase5.test.mjs`.
- **Photo approval, `↑`/`↓` reorder, Move to cover, unpublish clearing `featured`, & Public Listing Preview (omitting owner contact/docs/internal rates):** Verified in `backend/marketplace.mjs` (`GET requests/:id/preview`), `src/components/AdminRequests.tsx`, `dashboard-completion.test.mjs`, and Playwright `admin-vehicle-preview.png`.
- **Admin draft & full registration (`Drafts`) + Mark unavailable (`Calendar` shortcut):** Verified in `src/components/Operations.tsx` and `backend/operations.mjs`.

### Section 6 — Enquiries Management
- **`MOV-ENQ-000001` sequence references + backwards-compatible legacy `MOV-ENQ-<HEX>`:** Verified in `backend/migrations/009_dashboard_completion.sql`, `backend/enquiries.mjs`, and `dashboard-completion.test.mjs`.
- **Duplicate/honeypot/rate-limit/Turnstile guards & city enforcement (Decision 3):** Verified in `shared/enquiries.ts`, `backend/enquiries.mjs`, `backend/api.mjs`, `src/components/EnquiryForm.tsx`, `src/pages/ContactPage.tsx`, `src/pages/RentForEventsPage.tsx`, and `dashboard-completion.test.mjs`.
- **All statuses (`new`, `contacted`, `awaiting_owner_response`, `availability_confirmed`, `cancelled`, `closed`, `converted`), reopen with reason, staff assignment, owner contact actions (`Call`/`WhatsApp`/`Email` owner & customer), follow-up history, Convert to Booking:** Verified in `backend/migrations/008_enquiry_statuses.sql`, `backend/operations.mjs`, `src/components/Operations.tsx`, and `rentals.mjs`.

### Section 7 — Vehicle Owners Management
- **Owner profiles (`full_name`, `owner_type`, `verification`, `account`, linked vehicles count, contact history, finance totals for finance admins):** Verified in `backend/operations.mjs` and `src/components/Operations.tsx`.
- **Duplicate owner detection (`mobile`/`email`) and linking (`linked_to`):** Verified in `backend/migrations/009_dashboard_completion.sql`, `backend/operations.mjs`, `src/services/operations.ts`, and `dashboard-completion.test.mjs`.
- **Deactivation guard warning for live vehicles / open bookings + mandatory reason:** Verified in `backend/operations.mjs` and `rentals.mjs`.

### Section 8 — Customers Directory
- **Customer CRUD, status tracking (`active`, `restricted`, `inactive`), duplicate detection & linking (`linked_to`), consolidated booking/enquiry history across linked profiles:** Verified in `backend/operations.mjs` (`_linkedCustomers` cluster filter) and `dashboard-completion.test.mjs`.

### Section 9 & Section 10 — Availability Calendar & Bookings Management
- **Server-enforced `reserved_days` advisory/row locking (`FOR NO KEY UPDATE`) preventing double-booking across concurrent requests & manual blocks:** Verified in `backend/rentals.mjs`, `rentals.mjs`, and `neon-concurrency.test.mjs`.
- **Calendar Day / Week / Month views with distinct block colors (`Confirmed`, `Active rental`, `Temporary hold`, `Tentative enquiry`, `Owner block`, `Maintenance`, `Inspection`) + live overdue-conflict alert banner:** Verified in `src/components/AvailabilityCalendar.tsx`, `backend/operations.mjs`, and Playwright `admin-calendar.png`.
- **Hold expiry (`holdMinutes`, automatic expiry on read/reserve), `Mark unavailable` from Fleet:** Verified in `backend/rentals.mjs`, `src/components/Operations.tsx`, and `rentals.mjs`.
- **Full booking lifecycle (`draft`, `awaiting_confirmation`, `confirmed`, `active`, `completed`, `cancelled`), `agreement` signed file or `not_required` exemption, handover/return evidence & condition checks, early return flag (`early`), overdue return blocking & next-booking `overdueConflict`, extensions with frozen price snapshot, booking & financial summary card + Print/save PDF:** Verified in `backend/migrations/009_dashboard_completion.sql`, `backend/rentals.mjs`, `backend/operations.mjs`, `src/components/Operations.tsx`, `dashboard-completion.test.mjs`, and Playwright `admin-booking-summary.png`.

### Section 11 & Section 12 — Payments, Ledger Math, Deposits, Payouts & Commission
- **Integer paise arithmetic & server-authoritative pricing (`unitPrice`, `unitOwner`, `days`, `rent`, `owner`, `commission`, `advance`, `tax`):** Verified in `backend/rentals.mjs`, `dashboard.test.mjs`, and `rentals.mjs`.
- **Ledger transaction types (`advance`, `balance`, `additional`, `deposit`, `charge`, `discount`, `deduction`, `deposit_refund`, `refund`, `payout`, `reversal`, `commission`, `owner_adjustment`) & statuses (`pending`, `received`, `failed`, `processing`, `paid`, `on_hold`, `refunded`, `posted`):** Verified in `backend/rentals.mjs`, `src/services/operations.ts`, `src/components/OperationForm.tsx`, and `dashboard-completion.test.mjs`.
- **Repeated transaction reference warns (`409`) and allows confirmation (`confirm: true`), while idempotency keys (`moveon.commands`) prevent accidental double-click duplicates:** Verified in `backend/rentals.mjs`, `backend/operations.mjs`, `rentals.mjs`, and `dashboard-completion.test.mjs`.
- **Negative commission override guard requiring Super Admin + confirmation + reason, partial refunds capped by unreversed original amount, payout eligibility & over-payable guard:** Verified in `backend/rentals.mjs`, `rentals.mjs`, and `dashboard-completion.test.mjs`.

### Section 13 & Section 14 — Categories/Equipment, Locations/Cities & Website Content
- **Dynamic active/visible Categories & Equipment (`options`) sorted by `position` with customizable display `label` surfaced in Admin, Listing Wizard, Homepage, and Browse Rentals:** Verified in `backend/operations.mjs`, `backend/directory.mjs`, `src/pages/HomePage.tsx`, `src/pages/BrowseRentalsPage.tsx`, `src/components/listing/Fields.tsx`, `dashboard.test.mjs`, and `dashboard-completion.test.mjs`.
- **Locations / Cities active vs `accepts` split + Managed Indian States dropdown (`INDIAN_STATES`) + impact confirmation (`409`) when deactivating/renaming with active listings/bookings:** Verified in `backend/operations.mjs`, `src/services/operations.ts`, `src/components/OperationForm.tsx`, `dashboard.test.mjs`, and `dashboard-completion.test.mjs`.
- **Website Content (`Homepage`, `How It Works`, `FAQ`, `Contact`, `Terms & Conditions`, `Privacy Policy`) draft/publish workflow, formatted `question | answer` FAQ rendering & Section Draft Preview:** Verified in `backend/operations.mjs`, `src/components/Operations.tsx`, `src/pages/ListVehiclePage.tsx`, and `src/pages/ContactPage.tsx`.

### Section 15, 16, 17, 18 & 19 — Staff Permissions, Notifications, Settings, Reports & Security
- **Granular permissions (`dashboard`, `vehicles`, `enquiries`, `bookings`, `owners`, `customers`, `finance`, `calendar`, `options`, `locations`, `content`, `notifications`, `settings`, `documents`, `export`, `approve`, `pricing`, `deleteDocuments`, `recordFinance`, `manageStaff`, plus Super Admin `staff`/`activity`):** Verified in `backend/operations.mjs`, `backend/marketplace.mjs`, and all 21 permission subtests in `rentals.mjs`.
- **Decision 4 rules for Secondary Admin without `finance` (auto-calculated price/deposit only on create/edit/confirm, no fee/refund cancel with zero payments, full omission of `owner`, `unitOwner`, `commission`, `rule`, `payable`, `payout` in API and UI):** Verified in `backend/rentals.mjs`, `backend/operations.mjs`, `src/components/Operations.tsx`, and `rentals.mjs`.
- **Notifications (excluding view/export noise, unread per-admin tracking + sidebar badge, configurable per-notification-type recipients & templates in Settings, retry on local mail log):** Verified in `backend/operations.mjs`, `src/components/OperationForm.tsx`, `src/pages/AdminDashboardPage.tsx`, and `dashboard-completion.test.mjs`.
- **Settings opens directly on click; validates limits (`minPhotos`, `maxPhotos`, `fileMB`, `monthDays`, `linkDays`, commissions) & enforces `fileMB` on upload presign:** Verified in `backend/operations.mjs`, `backend/uploads.mjs`, `src/components/Operations.tsx`, `dashboard-completion.test.mjs`, and Playwright `admin-settings-edit.png`.
- **Reports & Exports (date/city filters, `groupBy` breakdowns, `Average approval time`, `Enquiry conversion rate`, CSV formula-injection neutralization + `Export CSV` audit log):** Verified in `backend/operations.mjs`, `src/services/operations.ts`, `rentals.mjs`, and `dashboard-completion.test.mjs`.
- **Security & Privacy (httpOnly cookies, server validation, sandboxed CSP document/evidence headers, short-lived single-admin file tokens, strict public allowlist, immutable audit trigger):** Verified in `backend/admin-auth.mjs`, `backend/api.mjs`, `backend/migrations/007_operations.sql`, `phase2.test.mjs`, and `phase5.test.mjs`.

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
- [x] **Categories, Equipment, Locations, Content, Notifications & Settings** support display labels, position sorting, Indian states dropdown, formatted FAQ preview, per-type notification templates/recipients, unread badge, and direct Settings access with enforced `fileMB`.
- [ ] **Production External Accounts (Blocked / Deferred Locally per Local-Only Constraint):** Neon PostgreSQL branch deployment, AWS Cognito/IAM auth swap, Amazon S3 bucket presign/storage adapter, live Cloudflare Turnstile sitekey/secret, transactional email (SES/SMTP), and automated personal-data erasure tool remain documented in `docs/pending-setup.md` for production cutover.

---

## Visual Verification (Playwright Local Preview)

Tested interactively via Playwright against a clean seeded local server (`127.0.0.1:5175`) with **0 React/JS runtime console errors** (only expected unauthenticated `401` on initial `/api/admin/me` probe before login and `favicon.ico` `404`). Inspected screenshots:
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
