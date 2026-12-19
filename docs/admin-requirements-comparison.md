# What changed in the complete dashboard specification

The numbered file in commit `7ac5f8b` is the source of truth. The earlier attachment identified as the 305-line version reads as 280 physical lines here. Comparing after removing Markdown emphasis, code ticks and surrounding whitespace found every prose and list requirement in the earlier text. All nine tables and the numbered structure were absent. The tables below reproduce every omitted rule, with the reason each matters for verification.

## 5. Dashboard metrics

Defines exclusions, included booking states, the seven-day horizon and when each amount counts. [Source lines 110–127](moveon-admin-dashboard-requirements.md#L110)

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

## 6. Enquiry states

Defines the four open states, the conversion rule and why closing also requires a reason. [Source lines 170–178](moveon-admin-dashboard-requirements.md#L170)

| Status | Meaning |
|---|---|
| New | Nobody has acted on it |
| Contacted | Customer has been contacted |
| Awaiting Owner Response | Waiting for the owner to confirm |
| Availability Confirmed | Owner has confirmed the dates |
| Converted to Booking | A linked booking exists |
| Cancelled | Customer withdrew; reason required |
| Closed | Did not convert; reason required |

## 7. Vehicle state mapping

Distinguishes approval from publication and maps both labels to sidebar groups. [Source lines 210–219](moveon-admin-dashboard-requirements.md#L210)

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

## 10. Independent state axes

Includes a separate draft and an agreement exemption. [Source lines 309–313](moveon-admin-dashboard-requirements.md#L309)

| Type | Values |
|---|---|
| Booking | Draft, Awaiting Confirmation, Confirmed, Active Rental, Completed, Cancelled |
| Payment | Unpaid, Partially Paid, Fully Paid |
| Agreement | Not Required, Pending, Signed |

## 10. Allowed transitions

Fixes the graph and makes both terminal states final. [Source lines 325–331](moveon-admin-dashboard-requirements.md#L325)

| From | To |
|---|---|
| Draft | Awaiting Confirmation, Confirmed, Cancelled |
| Awaiting Confirmation | Confirmed, Cancelled |
| Confirmed | Active Rental, Cancelled |
| Active Rental | Completed |
| Completed, Cancelled | None |

## 12. Accounting formulas

Specifies the payer and beneficiary distinction and direct owner collections. [Source lines 368–374](moveon-admin-dashboard-requirements.md#L368)

| Amount | Calculation |
|---|---|
| Moveon commission | Agreed customer rent − agreed owner amount |
| Customer total | Agreed customer rent + charges to customer + taxes − customer discounts |
| Customer balance | Customer total − payments received + refunds paid, excluding deposits |
| Owner payable | Agreed owner amount + charges belonging to the owner − owner deductions |
| Owner payout due | Owner payable − payouts already paid − rent the owner collected directly |

## 12. Illustrative calculation

Fixes the example amounts and denominator. These are not commercial defaults. [Source lines 378–383](moveon-admin-dashboard-requirements.md#L378)

| Item | Amount |
|---|---:|
| Owner amount | ₹8,000 |
| Commission, 25% added on top | ₹2,000 |
| Customer rent | ₹10,000 |
| Refundable deposit, held separately | ₹5,000 |

## 17. Role defaults

Separates approval from pricing, viewing documents from deletion and reading finance from writing it. [Source lines 480–491](moveon-admin-dashboard-requirements.md#L480)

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

## 21. Provisional settings

Supplies all twelve interim decisions. The short text ended with an instruction to use defaults without specifying them. [Source lines 548–561](moveon-admin-dashboard-requirements.md#L548)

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

## Lost headings and scope

The old text omitted the document title and every heading below. In particular it did not delimit dashboard date rules, finance subledgers, the approval workflow, report placement or the exact start of the acceptance checklist.

- 1. Purpose and scope — How this document fits with the others
- 2. UI rule: do not change the existing design — section heading
- 3. Sidebar — section heading
- 4. Rules for every section — Records, Lists, Changes, Money, Security, Contact buttons, Exports
- 5. Dashboard — Metrics, Behaviour
- 6. Enquiries — Public forms, List, Features, Statuses
- 7. Vehicles — List, Features, Statuses, Approval, Pricing, Documents
- 8. Owners — List, Features, Statuses
- 9. Customers — section heading
- 10. Bookings — List, Features, Statuses, Allowed status changes, What a booking saves
- 11. Availability calendar — Rules
- 12. Payments and finance — Calculations, Payment records, Commissions, Security deposits, Owner payouts, Additional charges and refunds
- 13. Categories and equipment — section heading
- 14. Locations and cities — section heading
- 15. Website content — section heading
- 16. Notifications — Create a notification when, Features
- 17. Admin users and roles — section heading
- 18. Reports — section heading
- 19. Settings — section heading
- 20. It is complete when — section heading
- 21. [TO CONFIRM WITH MOVEON] — section heading
