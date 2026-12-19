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
- `backend/migrations/007_operations.sql`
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
- `src/components/AdminRequests.tsx`
- `src/components/AvailabilityCalendar.tsx`
- `src/components/EnquiryForm.tsx`
- `src/components/HeroSlideshow.tsx`
- `src/components/LocationModal.tsx`
- `src/components/OperationForm.tsx`
- `src/components/Operations.tsx`
- `src/components/VehicleCard.tsx`
- `src/components/VehicleEditor.tsx`
- `src/components/listing/Wizard.tsx`
- `src/components/listing/model.ts`
- `src/data/marketplaceData.ts`
- `src/pages/AdminDashboardPage.tsx`
- `src/pages/BrowseRentalsPage.tsx`
- `src/pages/ContactPage.tsx`
- `src/pages/CorrectionPage.tsx`
- `src/pages/HomePage.tsx`
- `src/pages/ListVehiclePage.tsx`
- `src/pages/PoliciesPage.tsx`
- `src/pages/RentForEventsPage.tsx`
- `src/services/admin.ts`
- `src/services/catalogue.ts`
- `src/services/directory.ts`
- `src/services/listingService.ts`
- `src/services/operations.ts`
- `src/services/useInbox.ts`
- `docs/admin-local.md`
- `docs/pending-setup.md`
