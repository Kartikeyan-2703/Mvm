# Moveon admin on a development machine

Run `npm run dev:local` from the repository root after installing the root and backend dependencies. Open [Admin](http://127.0.0.1:5174/admin) on the same computer. The frontend-only Vite server does not provide this API.

On an empty development database choose a name such as `moveon` and use the code printed in the server terminal. This first account becomes the Super Admin. Remember the name. After restarting, use that same name and the fresh terminal code. If the server is already running, use its original terminal. Other staff use their own generated login codes. Keep codes private. Sessions expire after eight hours or when the server stops.

The local server applies the migrations and persists records and uploads between restarts. Use fictional contacts and test files. No cloud account is needed. The local email adapter records attempts as **Not sent**. Opening Notifications checks for due reminders. No unattended scheduler or live payment processing runs locally.

## Walkthrough

1. Open [List Your Vehicle](http://127.0.0.1:5174/list-vehicle). Submit a test listing with photos. Review it in admin, set a customer price and publish. Confirm the vehicle appears in Browse.
2. Submit an enquiry from the public vehicle page. Find it in Customer Enquiries and start a booking. Check the customer and vehicle carried over. Review the dates and the quoted rates before confirming.
3. Try an overlapping booking in another session. Check the calendar and open the first booking. Change the listing price and confirm the booking retained its agreed rates.
4. Record the payment, deposit and agreement. Complete handover and return, then record the deposit refund and owner payout. Compare the booking and finance totals. Check that the deposit did not increase revenue.
5. Check the dashboard breakdowns with city and date filters. Review the activity history and notification delivery log.
6. Create a restricted staff account and sign in using a private browser window. Revoke access from the first window and retry the restricted action. Confirm that sensitive records stay inaccessible.
7. Restart the local server and verify that saved changes remain.

## Operating assumptions

[Section 21](moveon-admin-dashboard-requirements.md#L544) defines the current provisional defaults. [The verification report](admin-verification.md) lists remaining UI and policy gaps. Earlier follow-ups and quotes retain their original status until classified. Review the rental calculations before live use, including the 30-day month default and rounding up partial periods. Settings can tighten file and edit-link limits within the existing safety caps. Financial entries record transactions handled outside the app. Dashboard queries use the local dataset and need volume testing before rollout.

## Files changed in the initial implementation

- `backend/admin-auth.mjs`
- `backend/api.mjs`
- `backend/corrections.mjs`
- `backend/directory.mjs`
- `backend/enquiries.mjs`
- `backend/local-mail.mjs`
- `backend/marketplace.mjs`
- `database/migrations/007_operations.sql`
- `backend/operations.mjs`
- `backend/rentals.mjs`
- `backend/submissions.mjs`
- `backend/uploads.mjs`
- `backend/tests/admin.mjs`
- `backend/tests/phase1.test.mjs`
- `backend/tests/phase5.test.mjs`
- `backend/tests/rentals.mjs`
- `shared/enquiries.ts`
- `shared/listingValidation.ts`
- `frontend/src/components/AdminRequests.tsx`
- `frontend/src/components/AvailabilityCalendar.tsx`
- `frontend/src/components/EnquiryForm.tsx`
- `frontend/src/components/HeroSlideshow.tsx`
- `frontend/src/components/LocationModal.tsx`
- `frontend/src/components/OperationForm.tsx`
- `frontend/src/components/Operations.tsx`
- `frontend/src/components/VehicleCard.tsx`
- `frontend/src/components/VehicleEditor.tsx`
- `frontend/src/components/listing/Wizard.tsx`
- `frontend/src/components/listing/model.ts`
- `frontend/src/data/marketplaceData.ts`
- `frontend/src/pages/AdminDashboardPage.tsx`
- `frontend/src/pages/BrowseRentalsPage.tsx`
- `frontend/src/pages/ContactPage.tsx`
- `frontend/src/pages/CorrectionPage.tsx`
- `frontend/src/pages/HomePage.tsx`
- `frontend/src/pages/ListVehiclePage.tsx`
- `frontend/src/pages/PoliciesPage.tsx`
- `frontend/src/pages/RentForEventsPage.tsx`
- `frontend/src/services/admin.ts`
- `frontend/src/services/catalogue.ts`
- `frontend/src/services/directory.ts`
- `frontend/src/services/listingService.ts`
- `frontend/src/services/operations.ts`
- `frontend/src/services/useInbox.ts`
- `docs/admin-local.md`
- `docs/pending-setup.md`
