Moveon -- List Your Vehicle Page
Owner Registration Requirements & Functional Specification
Document purpose: Define the information Moveon should collect from
food truck, food cart and food trailer owners, and the essential
features the "List Your Vehicle" page must provide.
1. Page objective
The List Your Vehicle page allows vehicle owners to submit their
food truck, food cart or food trailer to Moveon for rental listing.

The page must: - Explain the benefits of listing a vehicle on Moveon. -
Collect owner and vehicle information in a clear, structured form. -
Support multiple photographs and relevant document uploads. - Allow
owners to save progress only if that feature is implemented. - Submit
the listing for Moveon admin verification. - Clearly explain that
submission does not mean the vehicle is immediately published or
booked. - Show a confirmation after successful submission.

Important: In the initial release, owners can submit a listing
without having a full owner dashboard or login account. Admins manage
verification and publication.
2. Recommended page layout
A. Page header / hero
Include: - Page title: List Your Vehicle & Earn with Moveon - Short
explanation: "Have an unused food truck, cart or trailer? List it on
Moveon and connect with people looking to rent." - Primary CTA: Start
Listing - A relevant, high-quality food truck / food cart
photograph. - A short trust note: "Every submission is reviewed by the
Moveon team before it is published."
B. Benefits section
Explain the value to owners: - Earn rental income from an idle
vehicle. - Reach customers looking for food trucks and carts. - Receive
enquiries through Moveon. - Let Moveon coordinate enquiries and booking
discussions. - No need to manage a public listing independently.

Do not promise guaranteed bookings or income.
C. How listing works
Show a simple sequence: 1. Submit owner and vehicle details. 2. Moveon
reviews the information and documents. 3. Moveon contacts the owner if
clarification is needed. 4. Approved vehicle is published. 5. Moveon
shares relevant customer enquiries and coordinates the next steps.
D. Listing form
Use a multi-step form rather than one very long page. Show: - Step names
and progress indicator. - Required-field indicators. - Back and Continue
controls. - Save-and-continue-later only if account-based saving is
supported. - A review step before final submission. - Clear error
messages and upload progress.
E. FAQ and support
Include common questions: - Is there a fee to submit a vehicle? - When
will my listing be published? - Can I list more than one vehicle? - What
documents are required? - How does Moveon handle customer enquiries? -
Can I change my rental price or availability later? - Does submitting a
listing guarantee a rental? - How does Moveon's commission work?

The answers and commercial terms must be approved by Moveon before
publication.
F. Final CTA / contact
Include: - "Need help listing your vehicle?" - Moveon phone / WhatsApp
contact. - Link to Terms & Conditions and Privacy Policy.
3. Information to collect from the owner
Step 1 -- Owner / contact information
  Field            Input                         Required Notes
  Owner full name  Text                               Yes Person
responsible for
the listing

  Owner type       Individual /                       Yes Controls whether
Business                               business fields
appear

  Business /       Text                       Conditional Required for
company name                                            business owners

  Mobile number    Phone                              Yes Include country
code

  WhatsApp number  Phone                              Yes Allow "Same as
mobile"

  Email address    Email                              Yes Used for
submission
updates

  Contact          Phone / WhatsApp                   Yes Preferred way to
preference       / Email                                reach the owner

  Address /        Address fields                     Yes Do not display
locality                                                the full address
publicly

  City             Select /                           Yes Public listing
autocomplete                           can show city

  State            Select                             Yes Initially
support Tamil
Nadu, but design
for India
PIN code         Text / numeric                     Yes Validate Indian
PIN code where
applicable
Conditional fields: If the owner is a business, collect business
name and business contact details. Avoid asking for unnecessary personal
information.
Step 2 -- Vehicle identity and basic details
  Field            Input                         Required Notes
  Listing title    Text                               Yes Example: "Fully
Equipped Food
Truck --
Chennai"

  Vehicle category Select                             Yes Food Truck /
Food Cart / Food
Trailer

  Vehicle          Select or text                      No Only if Moveon
subcategory /                                           defines useful
style                                                   options

  Short            Textarea                           Yes Brief
description                                             public-facing
summary

  Detailed         Textarea                           Yes Layout, use,
description                                             condition and
notable features

  Manufacturing    Year                     If applicable Allow "Not sure"
year                                                    if appropriate

  Vehicle          Select                             Yes Excellent / Good
condition                                               / Fair / Needs
repair

  Ownership type   Select                             Yes Self-owned /
Company-owned /
Leased with
written rental
authorization

  Registration     Text                       Conditional Collect only
number                                                  where applicable
and necessary

  Vehicle make /   Text                     If applicable Particularly
model                                                   relevant to
motor vehicles
Is it currently  Yes / No                           Yes If no, request
operational?                                            explanation and
review carefully
Public listing rule: Never display registration numbers, document
numbers or private owner information on the public vehicle page.
Step 3 -- Dimensions and physical specifications
  Field            Input                         Required Notes
  Length           Number                             Yes Store unit
explicitly

  Width            Number                             Yes Store unit
explicitly

  Height           Number                             Yes Store unit
explicitly

  Measurement unit Select                             Yes Feet / metres

  Approximate      Number                              No Include kg unit
weight                                                  

  Number of        Number                              No Useful for
serving windows                                         customer
planning

  Interior layout  Textarea                            No Describe cooking
and serving
arrangement

  Seating /        Yes / No /                          No If relevant
customer area    description                            
Other dimensions Textarea                            No Turning radius,
/ restrictions                                          height
clearance, etc.
Step 4 -- Kitchen equipment and facilities
Use searchable checkboxes or grouped multi-select controls. Owners
should select only equipment actually available in the vehicle.

Cooking equipment - Gas stove / burner - Commercial range - Deep
fryer - Griddle / tawa - Grill - Oven - Microwave - Other cooking
equipment

Storage and refrigeration - Refrigerator - Freezer - Chiller - Dry
storage cabinets - Other storage

Preparation and serving - Stainless-steel preparation counter -
Worktable - Serving counter - Serving window - Display cabinet - Exhaust
hood / chimney - Other

Cleaning and safety - Sink - Handwashing facility - Fire
extinguisher - First-aid kit - Waste bin - Other

Additional fields: - Equipment condition: Excellent / Good / Fair /
Needs repair. - Equipment notes: Optional textarea. - Are any appliances
excluded from the rental? Yes / No; if yes, explain.
Step 5 -- Electrical and power setup
  Field            Input                         Required Notes
  Electrical setup Yes / No                           Yes
available                                               

  Power source     Multi-select                       Yes External supply
/ Generator /
Battery /
Inverter

  Voltage          Number / select                     No If known

  Generator        Yes / No                           Yes
available                                               

  Generator        Number (kVA)               Conditional If generator is
capacity                                                available

  Inverter /       Yes / No                           Yes
battery backup                                          

  Number of power  Number                              No
outlets                                                 
Electrical notes Textarea                            No Mention power
requirements and
limitations
Step 6 -- Water, drainage and sanitation
  Field            Input                         Required Notes
  Fresh-water tank Yes / No                           Yes 

  Fresh-water      Number (litres)            Conditional If available
capacity                                                

  Wastewater tank  Yes / No                           Yes 

  Wastewater       Number (litres)            Conditional If available
capacity                                                

  Sink             Yes / No                           Yes Can be prefilled
from equipment
selection

  Handwashing      Yes / No                           Yes
facility                                                

  External water   Yes / No                           Yes
connection                                              

  Drainage         Select / text                       No Describe
arrangement                                             disposal
arrangement
Water /          Textarea                            No Include
sanitation notes                                        limitations
Step 7 -- Rental pricing and commercial terms
  Field            Input                         Required Notes
  Daily rental     Currency (INR)      At least one price
price                                          required 

  Weekly rental    Currency (INR)                      No
price                                                   

  Monthly rental   Currency (INR)                      No
price                                                   

  Event rental     Currency (INR)                      No Can be "Quote
price                                                   required"

  Security deposit Currency (INR)                     Yes Allow zero only
if policy
permits

  Minimum rental   Number + unit                      Yes Days / weeks /
duration                                                months

  Maximum rental   Number + unit                       No
duration                                                

  Price negotiable Yes / No                           Yes 

  Transportation / Fixed amount /                     Yes Avoid ambiguous
delivery charge  Negotiable / Not                       blank values
available                              

  Setup /          Amount / Not                        No
installation     applicable
charge                                                  

  Other charges    Textarea                            No Explain any
additional cost
Taxes included?  Yes / No / To be                   Yes Final tax
confirmed                              treatment
requires
business
decision
Pricing rules - Require at least one rental rate. - Validate that
prices are non-negative. - Make currency explicit (INR for the initial
India launch). - Clearly distinguish rental price from security deposit
and additional charges. - Do not silently add Moveon's commission to the
owner's submitted rate. The platform's customer-facing pricing policy
must be decided separately. - Show owners the commission and payout
terms before they agree to list, once those terms are finalized.
Step 8 -- Location, delivery and availability
  Field            Input                         Required Notes
  Current vehicle  City select                        Yes
city                                                    

  Vehicle pickup   Text / address                     Yes Private; show
locality                                                only approved
public location
detail

  PIN code         Text                               Yes 

  Vehicle          Date                               Yes
available from                                          

  Availability     Select                             Yes Available now /
type                                                    From a date /
Seasonal /
Contact to
confirm

  Preferred rental Multi-select                       Yes Daily / Weekly /
types                                                   Monthly / Event

  Available for    Yes / No                           Yes
events                                                  

  Available for    Yes / No                           Yes
business use                                            

  Delivery         Yes / No                           Yes
available                                               

  Pickup available Yes / No                           Yes 

  Delivery radius  Number (km)                Conditional If delivery is
offered
Availability     Textarea                            No Dates or
notes                                                   restrictions
Initial release: A starting availability date and owner-provided
availability notes may be enough. A full availability calendar can be
added later. Admin must confirm availability before a booking is
confirmed.
Step 9 -- Vehicle photographs and videos
Allow multiple image uploads and show previews before submission.

Recommended photographs 1. Front exterior view. 2. Rear exterior
view. 3. Left-side exterior view. 4. Right-side exterior view. 5. Full
interior view. 6. Kitchen / cooking area. 7. Equipment close-ups. 8.
Serving counter / window. 9. Electrical / generator setup, if relevant.
10. Water tank / sink setup, if relevant.

Recommended upload rules: - Minimum: 5 clear photographs, if practical
for the vehicle type. - Maximum: 15 photographs for the initial
release. - Accepted formats: JPG, JPEG, PNG, WebP. - Set a reasonable
file-size limit and display it beside the upload control. - Allow image
preview, removal and reordering. - Let the owner choose a cover
photograph. - Validate file type and size on both frontend and
backend. - Compress / resize images where appropriate. - Show upload
progress and clear upload errors.

Optional: Short vehicle walkaround video. Add only if storage and
moderation requirements are supported.
Step 10 -- Ownership and verification documents
Collect only documents that are relevant to the vehicle and the owner's
legal right to rent it.
  Document                Requirement             Notes
  Owner identity proof    As required by          Use secure private
verification policy     upload

  Ownership proof         Required for            Appropriate proof of
verification            ownership

  Vehicle RC              If applicable           For registered motor
vehicles

  Insurance               If applicable /         Record expiry where
required                relevant

  Business registration   If business owner and
applicable              

  Written authorization   If leased or not        Must establish right to
from owner / lessor     directly owned          rent

  Relevant permits /      Where applicable        Depends on vehicle and
licences                                        intended use
Other supporting        Optional                Explain document type
document
Additional fields: - Document type. - Document file. - Expiry date,
where applicable. - Owner declaration that submitted information is
accurate.

Privacy and security - Documents must be stored in private storage,
not in a public image folder. - Only authorized admins should be able to
view or download them. - Use access-controlled, short-lived download
links where supported. - Do not expose identity numbers, RC details or
document URLs in public APIs. - Define retention and deletion rules. -
Do not collect Aadhaar or other highly sensitive identity information
unless there is a clear, lawful and approved business need.
Step 11 -- Additional information and declarations
  Field                                        Input                 Required
  Available for physical inspection            Yes / No                   Yes
Inspection locality                          Text               Conditional
Known damage / defects                       Textarea     Yes; allow "None"
Maintenance / service notes                  Textarea                    No
Special rental conditions                    Textarea                    No
Additional information                       Textarea                    No
Accept Terms & Conditions                    Checkbox                   Yes
Acknowledge Privacy Policy                   Checkbox                   Yes
Confirm accuracy and authority to list       Checkbox                   Yes
Consent to be contacted about this listing   Checkbox                   Yes

Keep consent statements clear, separate and linked to the relevant
policies. Record the policy version and submission timestamp.
4. Final review and submission
Before submission, show a review page containing: - Owner contact
summary. - Vehicle category and basic information. - Dimensions. -
Equipment and facilities. - Electrical and water details. - Rental
prices and deposit. - Location and availability. - Selected
photographs. - Uploaded document names (not public document links). -
Terms and declarations.

Provide an Edit action for each section.

Final button: Submit Vehicle for Verification

Show a confirmation message after successful submission:
Thank you for submitting your vehicle to Moveon. Your details have
been received and will be reviewed by our team. We may contact you if
additional information or verification is required. Your vehicle will
be published only after approval.

Generate and display a unique submission reference, for example
MOV-LST-000123.

Do not show "Listing published" immediately after submission.
5. Submission status and admin workflow
Each submitted listing should have a status.
  Status                              Meaning
  Draft                               Owner has not submitted the form
(only if drafts are supported)

  Submitted                           Form received successfully

  Under Review                        Admin is reviewing details

  More Information Required           Admin needs clarification or
corrections

  Approved                            Admin has approved the listing

  Published                           Listing is visible publicly

  Rejected                            Admin has declined the submission

  Inactive                            Listing is temporarily not
available
Archived                            Listing is no longer active
Recommended workflow:
1. Owner submits the form.
2. Backend validates and stores the submission.
3. Admin receives a notification.
4. Admin reviews owner details, vehicle details, images and documents.
5. Admin approves, rejects or requests corrections.
6. Moveon contacts the owner where necessary.
7. Approved listing is published.
8. Owner is informed of the outcome.
Keep an audit history of status changes, the admin who made each
decision, timestamps and internal notes.
6. Essential functional requirements
The page must not be only a visual form. It must work end-to-end.
Form behaviour
- Multi-step navigation.
- Frontend and backend validation.
- Required and optional field indicators.
- Conditional fields based on owner type, vehicle category and
  equipment selections.
- Clear error messages beside invalid fields.
- Preserve entered data when moving between steps.
- Prevent accidental duplicate submissions.
- Disable the submit button while the request is processing.
- Show success and failure states.
- Mobile-friendly controls and upload experience.
File handling
- Multiple vehicle image uploads.
- Image previews, deletion and reordering.
- Cover image selection.
- Private document uploads.
- File type and size validation.
- Secure storage and controlled access.
- Upload progress and retry handling.
Backend behaviour
- Create an owner record or associate the submission with an existing
  owner.
- Support one owner submitting multiple vehicles.
- Create a vehicle listing with a pending-review status.
- Store pricing, specifications, availability, images and documents in
  structured records.
- Generate a unique submission reference.
- Notify admins of new submissions.
- Keep an approval and audit trail.
- Prevent unapproved listings from appearing in public search results.
Admin requirements
- View and search submissions.
- Filter by status, city and vehicle category.
- View owner and vehicle details.
- Securely inspect verification documents.
- Approve, reject or request more information.
- Add internal notes.
- Edit listing information with an audit trail.
- Publish, unpublish or deactivate listings.
- Contact the owner using the submitted contact details.
7. Important UX and design requirements
- Use a clean, premium marketplace design rather than a traditional
  contact form.
- Follow Moveon's established design system: forest green #174C3C,
  warm cream #F8F6F0 and orange #F28C45.
- Use clear headings and short helper text.
- Make the form mobile-first and responsive.
- Use dropdowns, searchable selects, checkboxes and date pickers where
  appropriate.
- Use currency formatting such as ₹2,000.
- Explain why sensitive documents are requested.
- Show accepted file formats and maximum upload sizes before upload.
- Make the progress indicator visible throughout the form.
- Keep the final review step easy to understand.
- Provide WhatsApp / phone support for owners who need assistance.
- Avoid asking for the same information more than once.
8. Suggested validation rules
  Field                               Validation
  Owner name                          Required; sensible length; reject
whitespace-only input

  Mobile / WhatsApp                   Valid phone format with country
code

  Email                               Valid email format

  City / State / PIN                  Required and valid for supported
locations

  Vehicle category                    Must match an allowed category

  Dimensions                          Positive numbers; unit must be
recorded

  Manufacturing year                  Must not be in the future

  Rental prices                       Non-negative; at least one rate
required

  Security deposit                    Non-negative

  Minimum duration                    Positive number

  Available-from date                 Valid date; business policy
determines whether past dates are
allowed

  Images                              Allowed MIME type, extension and
size; verify file content
server-side

  Documents                           Allowed file types and size;
malware scanning where available

  Terms acceptance                    Must be explicitly accepted
Submission                          Server-side validation and
duplicate-submit protection
Never rely only on frontend validation.
9. Suggested data model
Keep owner details separate from vehicle details because one owner may
list multiple vehicles.

Suggested entities:
  Entity                              Responsibility
  Owner                               Owner identity and contact details

  Vehicle                             Category, title, description,
condition and basic identity

  VehicleDimensions                   Length, width, height and physical
specifications

  VehicleEquipment                    Selected equipment and condition

  VehicleElectricalSetup              Power source, generator and
electrical specifications

  VehicleWaterSetup                   Water tanks, sink and sanitation
details

  VehiclePricing                      Daily, weekly, monthly, event price
and deposit

  VehicleAvailability                 Availability dates, rental
preferences and delivery options

  VehicleImage                        Image path, display order and
cover-image flag

  VehicleDocument                     Private document metadata and
secure storage reference

  VehicleSubmission                   Submission reference, status and
submitted timestamp
VehicleApprovalHistory              Admin decisions, notes and
timestamps
This is a suggested logical model. Some details can be represented as
related tables or structured fields depending on the final database
design.
10. Recommended scope for the first release
Must have
- Owner contact form.
- Vehicle category and basic information.
- Dimensions.
- Kitchen equipment.
- Electrical setup.
- Water and sanitation details.
- Rental pricing and deposit.
- Location and availability.
- Multiple vehicle photographs.
- Ownership / verification document upload.
- Terms and declarations.
- Review and submit step.
- Unique submission reference.
- Admin review, approval and rejection.
- Admin notification.
- Secure private document storage.
- Public listing only after admin approval.
Can be added later
- Owner login and dashboard.
- Save-and-resume listing.
- Edit listing through an owner portal.
- Live availability calendar.
- Automated owner notifications.
- Video uploads.
- Online verification integrations.
- Automated document expiry reminders.
- Multiple staff users for an owner business.
11. Business decisions to confirm before development
The following points are not fully defined and should be confirmed with
Moveon:
1. Can individuals and businesses both list vehicles?
2. Can leased vehicles be listed, and what authorization is required?
3. Which exact documents are mandatory for each vehicle category?
4. Is there a listing fee or is submission free?
5. What commission applies to daily, weekly, monthly and event rentals?
6. Is the owner's submitted price the customer-facing price, or will
   Moveon apply a markup?
7. Who is responsible for vehicle delivery and pickup?
8. Who is responsible for permits, insurance and legal compliance?
9. What is the minimum photograph count and maximum upload size?
10. Will Moveon inspect every vehicle physically or only selected
    vehicles?
11. How long should submitted documents be retained?
12. How will owners be notified when a listing is approved or rejected?
13. Can owners request changes after a listing is published?
14. Who is responsible for keeping availability and pricing up to date?
Do not invent answers to these questions in the UI or terms. Confirm the
business policy first.
12. Definition of done
The List Your Vehicle page is ready for launch when:
- [ ] An owner can complete the form on desktop and mobile.
- [ ] All required fields are validated.
- [ ] Conditional fields work correctly.
- [ ] Multiple images can be uploaded, previewed and reordered.
- [ ] Documents are uploaded securely and are not publicly accessible.
- [ ] The backend stores owner and vehicle information correctly.
- [ ] One owner can submit multiple vehicles.
- [ ] A unique submission reference is generated.
- [ ] A new submission appears in the admin dashboard.
- [ ] Admin can review, approve, reject or request corrections.
- [ ] Unapproved vehicles never appear in public listings.
- [ ] The owner sees a clear submission confirmation.
- [ ] Errors, retries and duplicate submissions are handled safely.
- [ ] Privacy, consent and document-retention policies are in place.
Core principle: Make it easy for an owner to submit a complete and
trustworthy vehicle listing, while giving Moveon enough structured
information to verify, publish, price and manage that vehicle throughout
its rental lifecycle.