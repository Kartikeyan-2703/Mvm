# Moveon Admin Dashboard Requirements

## 1. Purpose and scope

The Moveon Admin Dashboard is the internal control centre for the food truck, food cart and food trailer rental marketplace. The Moveon team uses it to manage:

- Vehicle owners, their vehicles, approvals and public listings
- Customer enquiries, bookings and availability
- Payments, security deposits, commissions and owner payouts
- Categories, cities, website content and settings
- Admin users, permissions, activity history and reports

Customer communication, payment collection and owner payouts are done by hand outside the system. Every action and every rupee must still be recorded in it.

**Not included:** online payment processing, owner login, customer login, automatic WhatsApp messages, GST filing.

### How this document fits with the others

- `docs/list-your-vehicle-decisions.md` still applies in full, including its security and local-only rules.
- For the admin dashboard, this document replaces any older admin requirements file.
- Items marked **[TO CONFIRM WITH MOVEON]** are listed in section 21. Build them as settings. Do not invent the final policy.

## 2. UI rule: do not change the existing design

The current admin UI stays as it is. This work connects real data and behaviour to it.

- Do not change the layout, sidebar style, colours, fonts, spacing, cards, tables or existing page designs.
- Do not rename, remove or rearrange existing screens or menu items.
- Where a new field, tab, button, filter or page is needed, build it from the components already in the dashboard.
- If a feature cannot fit without changing an existing design, do not redesign it. List it and ask.
- Do not change the public website's design either. Only connect its existing forms and data.
- Replace mock data with real data. Use the existing style for loading, empty and error states.

## 3. Sidebar

1. Dashboard
2. Enquiries
3. Bookings
4. Vehicles
   - All Vehicles
   - Pending Approvals
   - Drafts / Needs Correction
   - Published
   - Rejected / Inactive
   - Featured Vehicles
5. Owners
6. Customers
7. Payments & Finance
   - Payment Records
   - Security Deposits
   - Commissions
   - Owner Payouts
   - Additional Charges / Refunds
8. Availability Calendar
9. Categories & Equipment
10. Locations / Cities
11. Website Content
12. Notifications
13. Admin Users & Roles
14. Settings

If an item is missing from the current sidebar, add it in the existing style. Reports have no separate item (section 18).

## 4. Rules for every section

### Records

- Every record has an internal ID and a readable reference: `MOV-LST` listing, `MOV-OWN` owner, `MOV-CUS` customer, `MOV-ENQ` enquiry, `MOV-BKG` booking, `MOV-PAY` payment, `MOV-OUT` payout. Example: `MOV-BKG-000001`.
- References are for display and search. They never give access to anything.
- Records with history are archived or deactivated, never permanently deleted. The exceptions are document deletion (section 7) and legally required removal of personal data.
- Dates and times display in India time (Asia/Kolkata).

### Lists

- Search, filters, sorting and pagination run on the server.
- Filters stay in place when an admin opens a record and comes back.
- Every list has loading, empty and error states.

### Changes

- Every change to a status, price, date, payment, permission or personal detail is logged with the admin, time, old value and new value. Rejections, cancellations and financial changes also need a reason.
- Logs cannot be edited or deleted from the dashboard.
- If two admins edit the same record, the second sees "This record was already changed" and must reload.
- A double click or retry never creates a second record.

### Money

- Currency is INR. Store amounts as whole paise and display them as ₹2,000.
- Calculate on the server. Never trust totals sent by the browser.

### Security

- Check login and permission on the server for every admin request, not only by hiding buttons.
- Documents, agreements, payment proofs and condition photos are private. They open through links that expire in 5 minutes, and every view is logged.
- Public pages never return owner details, owner rates, commission, customer data, internal notes or private files.

### Contact buttons

- Phone, email and WhatsApp buttons open the admin's own app with the details filled in. They do not record a message as sent. The admin adds a follow-up note.

### Exports

- Exports are CSV, follow the current filters, need the export permission and are logged.
- Text that starts with `=`, `+`, `-` or `@` is made safe, so it cannot run as a spreadsheet formula.

## 5. Dashboard

### Metrics

| Metric | Meaning |
|---|---|
| Total vehicles | All vehicles except archived |
| Published vehicles | Visible on the public site now |
| Pending approvals | Submitted or Under Review |
| Needing correction | More Information Required |
| Total owners / customers | All except inactive |
| New enquiries | Status is New |
| Awaiting owner response | Enquiries with that status |
| Confirmed bookings | Confirmed, rental not started |
| Active rentals | Handed over, not yet returned |
| Upcoming handovers / returns | Due in the next 7 days (set in Settings) |
| Completed / cancelled bookings | In the selected period |
| Rental value | Agreed customer rent on Confirmed, Active and Completed bookings |
| Commission earned | Moveon commission on Completed bookings only |
| Payments collected / outstanding | Customer payments received / still due, excluding deposits |
| Deposits held / due for refund | Refundable deposits, shown separately |
| Payouts pending / completed | Owner payouts by status |

- Booking metrics use the rental start date, completed bookings and commission use the completion date, cancelled bookings use the cancellation date, and payment metrics use the payment date.
- Rental value and commission are always shown separately. Deposits are never counted as revenue.

### Behaviour

- Filters: date range and city.
- Clicking a metric opens the matching filtered list, and the totals must agree.
- Show recent enquiries and recent bookings.
- Quick actions: add vehicle, review submissions, create booking, record payment.
- Alerts: overdue returns, overlapping dates, unpaid balances, deposits due for refund, pending payouts.
- Financial figures are visible only to admins with finance permission.

## 6. Enquiries

Every enquiry from the public vehicle, event and contact forms is saved here. The existing WhatsApp button stays as a second option for customers.

### Public forms

- Required: name, phone and consent to be contacted. Vehicle and event enquiries also need city or location, rental type, start date and duration.
- Optional: email and additional requirements. The vehicle is filled in automatically from a vehicle page.
- Use server validation, Turnstile, rate limiting and duplicate-submit protection.
- Show success with the enquiry reference only after the enquiry is saved. Never show a fake success.
- The message must say that an enquiry is not a confirmed booking.

### List

Enquiry ID, customer name and phone, vehicle or category, city, rental type, start date and duration, date received, status.

### Features

- Search by enquiry ID, customer, phone or vehicle.
- Filter by status, city, rental type, enquiry source, date received and requested dates.
- View full details, and contact the customer or the owner.
- Add notes and follow-up history, with an optional next follow-up date.
- Assign an enquiry to an admin from its detail page.
- Check the vehicle's availability for the requested dates.
- Convert to a booking without retyping anything.
- Export filtered enquiries.

### Statuses

| Status | Meaning |
|---|---|
| New | Nobody has acted on it |
| Contacted | Customer has been contacted |
| Awaiting Owner Response | Waiting for the owner to confirm |
| Availability Confirmed | Owner has confirmed the dates |
| Converted to Booking | A linked booking exists |
| Cancelled | Customer withdrew; reason required |
| Closed | Did not convert; reason required |

- Open enquiries can move between the first four statuses.
- "Converted to Booking" is set only by creating a booking, and one enquiry creates one booking.
- Cancelled and Closed enquiries can be reopened with a reason.

## 7. Vehicles

### List

Vehicle ID, title, main photo, category, owner, city, daily / weekly / monthly customer price, approval status, publication status, availability, date submitted, last updated.

### Features

- Add a vehicle on behalf of an owner, saving it as a draft if incomplete.
- View, edit, deactivate or archive a listing.
- Search, and filter by category, city, owner, price and status.
- Manage photos, cover photo and photo order.
- Manage dimensions, equipment, power, water and sanitation details.
- Manage rates, deposit, extra charges, delivery, pickup and event options.
- Set minimum and maximum rental duration.
- Mark as featured. Only published vehicles appear as featured on the public site.
- Preview the public page before publishing.
- Publish, unpublish or mark unavailable.
- Add internal notes, and view linked enquiries and bookings.

**Mark unavailable** blocks dates in the calendar. The listing stays public and shows as unavailable. **Unpublish** removes it from the public site.

### Statuses

Keep the status system already built and show it as two separate labels:

| Stored status | Approval label | Publication label | Sidebar list |
|---|---|---|---|
| draft | Draft | Not published | Drafts / Needs Correction |
| submitted, under_review | Pending Approval | Not published | Pending Approvals |
| more_info_required | Needs Correction | Not published | Drafts / Needs Correction |
| approved | Approved | Not published | All Vehicles |
| published | Approved | Published | Published |
| inactive | Approved | Unpublished | Rejected / Inactive |
| rejected | Rejected | Not published | Rejected / Inactive |
| archived | Archived | Not published | All Vehicles, with the archived filter |

- `draft` is new and only for vehicles added by an admin. It can move to submitted or archived.
- All other allowed status changes stay exactly as built.

### Approval

1. The vehicle is submitted and appears in Pending Approvals.
2. Admin reviews the owner, vehicle, photos and documents, and can correct details.
3. Admin approves, rejects or requests more information. The last two need a reason.
4. Admin sets the commission and customer price.
5. Admin publishes. Approving alone never makes a vehicle public.

- "Request more information" uses the private edit link already built.
- Through that link, the owner can also correct **their own rental rates**. They can never see or change the commission or customer price. A changed rate must be rechecked by admin before publishing.
- After publishing, a change to the owner's rate, ownership, category or documents is flagged for admin recheck. The public price stays the same until admin updates it.

### Pricing

- Owner rate and customer price are separate. The public site shows only the customer price.
- Commission is **added on top** of the owner's rate: customer price = owner rate + commission.
- Commission is a percentage or a fixed amount, filled in from the defaults in section 12 and editable per listing.
- Admin can override the customer price. The commission is then customer price minus owner rate, and it cannot be negative.
- Changing a listing's price never changes existing bookings.

### Documents

- Show which document types are provided, missing or expired.
- Documents can be deleted only when the listing is rejected or archived **and** it has no open booking, held deposit, unpaid payout or open dispute. The system checks this, and admin still confirms.
- A vehicle with a Confirmed or Active booking cannot be archived.

## 8. Owners

### List

Owner ID, name, phone, WhatsApp, email, individual or business, city, number of vehicles, verification status, account status, registration date.

### Features

- Add, view and edit owners. One owner can have many vehicles.
- View the owner's vehicles, documents, enquiries and bookings.
- View earnings, commission and payout history, with finance permission.
- Record verification decisions, notes and contact history.
- Show possible duplicates by phone or email. Admin decides whether to link them; nothing merges automatically.
- Export owner records.

### Statuses

Keep these separate:

- **Verification:** New, Verification Pending, Needs Information, Verified, Rejected
- **Account:** Active, Restricted, Inactive

Restricted or Inactive needs a reason. Warn admin about the owner's published vehicles and open bookings. Their vehicles cannot be newly published, but existing bookings are not cancelled automatically.

## 9. Customers

- A customer profile is created from an enquiry or a manual booking. Customers do not need an account.
- Search by name, phone or email.
- View contact details, enquiries, bookings, notes and preferences.
- Phone numbers are stored in one standard format with the country code.
- A matching phone or email shows "Possible existing customer". Admin links the records, and all history is kept.
- Status: Active, Restricted or Inactive. Restricted shows a warning when a booking is created.
- Never tell a person using a public form that their phone or email already exists.
- Export needs permission and is logged.

## 10. Bookings

A booking is a separate record from the enquiry it came from.

### List

Booking ID, customer, vehicle, owner, start and end dates, rental type, agreed customer rent, booking status, payment status, agreement status, assigned admin.

### Features

- Create from an enquiry or manually.
- Edit dates and agreed terms, with a reason and full history.
- Check availability before confirming.
- Record advance, balance, deposit, extra charges, discounts, damages and refunds.
- Upload the signed agreement.
- Record handover and return: date, time, condition notes, photos and the admin responsible.
- Extend a rental, only if the extra dates are free.
- Cancel with a reason, the cancellation terms applied and any refund due.
- Show the full financial breakdown, and print or download a booking summary.

### Statuses

These are tracked separately, because a booking can be confirmed while payment or the agreement is still pending.

| Type | Values |
|---|---|
| Booking | Draft, Awaiting Confirmation, Confirmed, Active Rental, Completed, Cancelled |
| Payment | Unpaid, Partially Paid, Fully Paid |
| Agreement | Not Required, Pending, Signed |

The system shows these as labels, without storing them as booking statuses:

- **Advance Pending:** the agreed advance has not been fully received
- **Handover Pending:** Confirmed, and the start date is today or has passed
- **Return Due / Overdue:** Active, and the end date is today / has passed
- **Payment Overdue:** a balance remains after its due date
- **Disputed:** a flag with a reason, added and resolved by admin, without losing the booking status

### Allowed status changes

| From | To |
|---|---|
| Draft | Awaiting Confirmation, Confirmed, Cancelled |
| Awaiting Confirmation | Confirmed, Cancelled |
| Confirmed | Active Rental, Cancelled |
| Active Rental | Completed |
| Completed, Cancelled | None |

- Active Rental needs a handover record. Completed needs a return record.
- Ending a rental early is recorded as an early return, then completed with any refund or charge.
- If the agreement is Pending or payment is incomplete at handover, warn admin. Whether this should block handover is a setting.
- A completed booking can still receive payments, refunds, deposit deductions and payouts.

### What a booking saves

Customer, owner, vehicle, original enquiry, dates, rental type, duration, agreed customer rent, agreed owner amount, commission and its rule, deposit, charges, discounts, taxes, advance and due dates, cancellation terms, agreement, handover and return records.

Prices and commission are **copied into the booking** when it is confirmed. Later changes to a listing or commission setting never change it.

## 11. Availability calendar

- Day, week and month views.
- Filter by city, category, owner and vehicle.
- Show confirmed bookings, active rentals, blocked dates, temporary holds and tentative enquiries in clearly different ways.
- Click an entry to open its booking, enquiry or block.
- Block dates for owner unavailability, maintenance or inspection, with a reason.

### Rules

- Confirmed and Active bookings reserve dates. Enquiries, drafts and bookings awaiting confirmation do not.
- The **database itself** must prevent overlapping reservations for one vehicle, even if two admins confirm at the same moment.
- Start and end dates are both reserved, so another rental cannot start on the return day.
- An overdue vehicle stays reserved until its return is recorded. Warn admin if this affects the next booking.
- Cancelling a booking releases its dates.
- Blocking dates that already have a booking is refused, and the booking is shown.
- A temporary hold must have an expiry time, and it releases automatically.

## 12. Payments and finance

Money is recorded manually. Nothing here charges a customer or pays an owner.

### Calculations

| Amount | Calculation |
|---|---|
| Moveon commission | Agreed customer rent − agreed owner amount |
| Customer total | Agreed customer rent + charges to customer + taxes − customer discounts |
| Customer balance | Customer total − payments received + refunds paid, excluding deposits |
| Owner payable | Agreed owner amount + charges belonging to the owner − owner deductions |
| Owner payout due | Owner payable − payouts already paid − rent the owner collected directly |

Example, for illustration only:

| Item | Amount |
|---|---:|
| Owner amount | ₹8,000 |
| Commission, 25% added on top | ₹2,000 |
| Customer rent | ₹10,000 |
| Refundable deposit, held separately | ₹5,000 |

The same ₹2,000 is 25% of the owner's rate but 20% of the customer's price. Always label it "25% of owner rate" so the two are never confused.

Every discount must state whether it reduces Moveon's commission, the owner's amount, or both. Commission cannot go below zero without an authorized admin's reason.

### Payment records

- Record booking, payer, recipient, amount, date, method, reference number, purpose and proof.
- Purpose: advance, rental balance, security deposit, additional charge or refund.
- Status: Pending, Received, Failed or Refunded.
- Only Received payments reduce the balance.
- Received payments are not edited or deleted. Mistakes are corrected with a reversal entry and a reason.
- Warn about a repeated reference number or a payment above the balance.
- Generate a receipt. It must not be called a tax invoice.

### Commissions

- Set default commission for daily, weekly, monthly and event rentals, as a percentage or fixed amount.
- New defaults apply only to future listings and pricing.
- View commission by booking, owner, city and date range.
- Adjusting commission on a booking needs finance permission and a reason.

### Security deposits

- Record amount due, amount collected, who holds it, refund due date, deductions, refund amount and refund date.
- Status: Due, Held, Partially Refunded, Refunded or Adjusted.
- Each deduction needs a reason and can have evidence attached.
- Refunds and deductions together cannot exceed the amount collected.

### Owner payouts

- A payout becomes eligible when the booking is Completed, the customer has fully paid and there is no open dispute.
- Show the owner amount, deductions, adjustments and final payout.
- Record method, date, reference number and proof.
- Status: Pending, Processing, Paid, Failed or On Hold.
- Prevent duplicate payouts and payouts above the amount due.
- Changing a payout needs finance permission and a reason.
- Do not store full bank account numbers. Record only the last four digits if needed.

### Additional charges and refunds

- Types: delivery, setup, inspection, equipment, damage, discount, refund and other.
- Each one states who pays it and whether it belongs to Moveon, the owner or a third party.
- Link every refund to the original payment. It cannot exceed the amount still refundable.

## 13. Categories and equipment

- Add, edit, activate, deactivate and reorder categories and equipment.
- Group equipment into cooking, storage, preparation and serving, cleaning and safety, electrical, and water and sanitation.
- Choose whether each option is visible to owners.
- The listing form and public filters use these lists.
- Options in use cannot be deleted, only deactivated. Existing listings keep them.

## 14. Locations and cities

- Add and edit states, cities and service areas.
- Set separately whether a city is active and whether it accepts new listings.
- Edit city descriptions for public pages.
- All forms and filters use this list. No free-text cities.
- Deactivating a city does not remove its existing listings or bookings. Warn admin about them first.
- New cities can be added without changing code.

## 15. Website content

- Edit the text and images already on the public site: homepage text, How It Works, FAQ, contact details and city descriptions.
- Choose the order of featured vehicles.
- Manage Terms & Conditions and Privacy Policy as dated versions. Old versions are kept, because consents refer to them.
- Save as draft, preview, then publish. Record who published each change.
- This changes content only, never page layout or design.
- Clean any formatted text on the server, so it cannot contain scripts.

## 16. Notifications

### Create a notification when

- An owner is registered or a vehicle is submitted or resubmitted
- A vehicle is approved, rejected or returned for correction
- An enquiry is received or assigned
- An owner response is needed
- A booking is confirmed or cancelled
- A payment is recorded or overdue
- A handover or return is approaching, or a return is overdue
- A deposit refund is due
- An owner payout is pending or completed

### Features

- Each admin has their own read and unread status. Clicking a notification opens its record.
- Admins see only notifications for sections they can access.
- Time-based reminders are sent once, not repeated every time the check runs.
- Templates, recipient settings, history, delivery status, failure log and retry.
- In-dashboard notifications work fully. Email uses an adapter: locally it is only logged, clearly marked "Not sent".
- Never put private document links or full financial details in a notification.

## 17. Admin users and roles

| Permission | Super Admin | Secondary Admin (default) |
|---|:---:|:---:|
| Enquiries, vehicles, owners, customers, bookings, calendar | Yes | Yes |
| Approve and publish vehicles | Yes | Yes |
| Set listing commission and customer price | Yes | No |
| View private documents | Yes | No |
| Delete documents | Yes | No |
| View finance | Yes | No |
| Record and change finance | Yes | No |
| Export data | Yes | No |
| Categories, cities and website content | Yes | No |
| Admin users and settings | Yes | No |

- A Super Admin can turn each permission on or off for each Secondary Admin.
- Create, edit and deactivate admin users. Each person has their own login.
- Deactivating an admin or changing their permissions takes effect immediately.
- The last active Super Admin cannot be deactivated or downgraded. Admins cannot raise their own permissions.
- Login, MFA, password reset and session expiry come from Cognito later. Until then, use the existing development-only login.
- Activity history is viewable here by admin, record, action and date.

## 18. Reports

Reports appear inside existing pages, not as a new sidebar item: operational reports on Dashboard, financial reports in Payments & Finance.

**Operational:** vehicles by category, city and status; approval time; owner registrations; enquiries by source, city and status; enquiry-to-booking conversion; bookings by date, city, vehicle and rental type; cancellations; booked days per vehicle; upcoming handovers and returns.

**Financial:** rental value, commission earned, other Moveon service revenue, payments collected, customer balances, deposits held and due, owner payable, payouts, refunds and adjustments.

- Filter by date range and city.
- Use the same definitions as section 5, so figures always match.
- Every total opens the records behind it.
- Keep cash collected separate from revenue earned.
- Financial reports need finance permission.

## 19. Settings

- Moveon phone, WhatsApp, support email and business address
- Default advance percentage and payment due days
- Deposit refund days
- Reminder timing for handovers, returns and payments
- Temporary hold duration
- Whether an unsigned agreement or unpaid balance blocks handover
- Photo and document limits (currently 3–15 photos, 10 MB per file)
- Edit link validity (currently 7 days)

Every change is logged. Passwords, API keys and connection strings never appear here.

## 20. It is complete when

- [ ] Every sidebar section uses real saved data, with no mock data in production.
- [ ] The existing admin and public design is unchanged.
- [ ] A public enquiry appears in admin and converts to a booking without retyping.
- [ ] Two admins cannot confirm overlapping dates for one vehicle, even at the same moment.
- [ ] A full rental works: enquiry, booking, payment, agreement, handover, return, deposit refund, payout.
- [ ] Changing a listing price or commission default does not change an existing booking.
- [ ] Booking totals, commission, balance and payout match hand-calculated examples, including discounts, refunds, damages and cancellation.
- [ ] Deposits are never counted as revenue.
- [ ] Duplicate payments, payouts and submissions are prevented.
- [ ] Documents cannot be deleted while a booking, deposit, payout or dispute is open.
- [ ] A Secondary Admin is blocked by the server, not only the screen, from anything without permission.
- [ ] Public responses contain no private, owner-rate or commission data.
- [ ] Dashboard totals match the lists they open.
- [ ] All previously passing listing tests still pass.

## 21. [TO CONFIRM WITH MOVEON]

Use the stated default until confirmed.

| Question | Default until confirmed |
|---|---|
| Is commission added on top of the owner's rate, or taken out of the customer's price? | Added on top |
| Commission for daily, weekly, monthly and event rentals | Empty; admin enters it per listing |
| Who collects customer payments? | Recorded per payment |
| Who holds the security deposit? | Recorded per booking |
| When is an owner paid? | After completion, full payment and no dispute |
| Cancellation and refund terms | Entered per booking |
| Advance percentage and payment due days | Empty; entered per booking |
| Can a new rental start on the day another ends? | No |
| How long does a temporary hold last? | 24 hours |
| Must the agreement and payment be complete before handover? | Warning only |
| What can a Secondary Admin access? | As in section 17 |
| Is GST charged, and on which amounts? | Entered manually; not calculated |
