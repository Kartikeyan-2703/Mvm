import { human, money } from './admin';
export type Item = Record<string, unknown> & {
  id: string;
  revision?: number;
  files?: { id: string; purpose: string }[];
  permissions?: string[];
};
export type Filters = Record<string, string>;
export type ResponseData = {
  recent?: Item[];
  calendar?: Item[];
  rows: Item[];
  count: number;
  choices: Record<string, { id: string; label: string }[]>;
  fileMB?: number;
  metrics?: {
    label: string;
    value: string;
    total: number;
    target?: { section: string; filters: Filters };
  }[];
  kpis?: {
    label: string;
    value: string;
    total: number;
    target?: { section: string; filters: Filters };
  }[];
};
export const tabs = [
  ['dashboard', 'Dashboard', 'dashboard'],
  ['vehicles', 'Vehicle Listings', 'local_shipping'],
  ['enquiries', 'Customer Enquiries', 'forum'],
  ['bookings', 'Bookings', 'event_note'],
  ['owners', 'Owners', 'badge'],
  ['customers', 'Customers', 'group'],
  ['finance', 'Payments & Finance', 'payments'],
  ['calendar', 'Availability Calendar', 'calendar_month'],
  ['options', 'Categories & Equipment', 'category'],
  ['locations', 'Locations / Cities', 'location_on'],
  ['content', 'Website Content', 'description'],
  ['notifications', 'Notifications', 'notifications'],
  ['staff', 'Admin Users & Roles', 'admin_panel_settings'],
  ['settings', 'Settings', 'settings'],
].map(([id, label, icon]) => ({ id, label, icon }));
export const permissions = [
  ...tabs.filter((t) => t.id !== 'staff').map((t) => t.id),
  'documents',
  'export',
  'approve',
  'pricing',
  'deleteDocuments',
  'recordFinance',
  'manageStaff',
];
export const forms: Record<string, string> = {
  owners:
    'full_name mobile whatsapp email owner_type business_name business_contact address city state pin contact_preference verification account notes linked_to reason confirm',
  customers: 'name phone email city preferences account notes linked_to reason',
  enquiries: 'status assigned follow_up note reason',
  create: 'listing_id customer_id name phone period start end assigned agreement terms tax confirm',
  convert: 'listing_id period start end assigned terms tax',
  confirm: 'advance dueDate quotedOwner quotedPrice reason confirm',
  edit: 'start end terms advance dueDate reason confirm',
  agreement: 'exempt file',
  condition: 'file',
  handover: 'time notes file confirm',
  return: 'time notes refundDue file',
  cancel: 'reason cancellation fee ownerFee refundDue',
  dispute: 'reason',
  block: 'listing_id kind start end expires reason',
  release: 'reason',
  settle: 'date status reason file confirm',
  finance:
    'kind amount date payer recipient collector method transaction holder status original beneficiary type ownerShare file reason confirm',
  fleet: 'featured',
  drafts: 'name city category notes',
  options: 'name label group position visible status',
  locations: 'state name areas description accepts status',
  settings:
    'phone whatsapp email address monthDays advancePercent dueDays refundDays reminderDays holdMinutes signed paid minPhotos maxPhotos fileMB linkDays dailyRule daily weeklyRule weekly monthlyRule monthly eventRule event recipients template',
  content: 'name text image effective',
  staff: 'name active super ' + permissions.join(' '),
};
export const labels: Filters = {
  listing_id: 'Vehicle',
  customer_id: 'Existing customer',
  owner_id: 'Owner ID',
  name: 'Name',
  signed: 'Block unsigned handover',
  paid: 'Block unpaid handover',
  phone: 'Phone (+91…)',
  mobile: 'Mobile (+91…)',
  whatsapp: 'WhatsApp (+91…)',
  file: 'Attach JPG, PNG or PDF',
  collector: 'Rent collected or refunded by',
  transaction: 'Transaction reference',
  confirm: 'Confirm after reviewing warnings',
  linked_to: 'Link matching customer',
  featured: 'Featured order (clear to remove)',
  ownerShare: 'Discount charged to owner (₹)',
  monthDays: 'Days per rental month (30)',
  advancePercent: 'Default advance (%)',
  minPhotos: 'Minimum photos (3)',
  maxPhotos: 'Maximum photos (15)',
  fileMB: 'File limit in MB (10)',
  linkDays: 'Edit link days (7)',
  label: 'Display label',
  quotedOwner: 'Quoted owner rate (₹)',
  quotedPrice: 'Quoted customer rate (₹)',
  expires: 'Hold expiry (IST)',
  accepts: 'Accept new listings',
  visible: 'Visible to owners',
  time: 'Time (IST, defaults to now)',
  fee: 'Cancellation fee (₹)',
  ownerFee: 'Owner cancellation share (₹)',
  method: 'Method (last four digits only)',
  advance: 'Agreed advance (₹)',
  tax: 'Agreed tax (₹)',
  amount: 'Amount (₹)',
  original: 'Original payment',
  exempt: 'Mark agreement not required',
  super: 'Super Admin',
};
export const fieldLabel = (k: string) => labels[k] || human(k.replace(/([A-Z])/g, ' $1'));
export const NOTIFICATION_TYPES = [
  { key: 'owner_registration', label: 'Owner registrations' },
  { key: 'listing_submitted', label: 'New vehicle submissions' },
  { key: 'listing_decision', label: 'Listing review / publish decisions' },
  { key: 'enquiry_created', label: 'Customer & event enquiries' },
  { key: 'enquiry_assigned', label: 'Assigned / awaiting owner enquiries' },
  { key: 'booking_created', label: 'Bookings & status changes' },
  { key: 'payment_recorded', label: 'Payments & financial adjustments' },
  { key: 'reminder_due', label: 'Handover, return & overdue reminders' },
  { key: 'deposit_refund_due', label: 'Deposit refunds due' },
  { key: 'payout_pending', label: 'Owner payouts pending' },
] as const;
export const INDIAN_STATES =
  'Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chhattisgarh|Goa|Gujarat|Haryana|Himachal Pradesh|Jharkhand|Karnataka|Kerala|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal|Andaman and Nicobar Islands|Chandigarh|Dadra and Nagar Haveli and Daman and Diu|Delhi|Jammu and Kashmir|Ladakh|Lakshadweep|Puducherry';
export const options: Filters = {
  groupBy: 'city|source|status|category|period|title|start|owner_name',
  sort: 'newest|oldest',
  period: 'daily|weekly|monthly|event',
  owner_type: 'individual|business',
  contact_preference: 'phone|email|whatsapp',
  verification: 'new|verification pending|needs information|verified|rejected',
  account: 'active|restricted|inactive',
  beneficiary: 'moveon|owner|third party',
  type: 'delivery|setup|inspection|equipment|damage|other',
  category: 'truck|cart|trailer',
  group:
    'category|cooking|storage|preparation and serving|cleaning and safety|electrical|water and sanitation',
  source: 'contact|event|vehicle',
  view: 'day|week|month',
  agreement: 'pending|not_required',
  signed: 'yes|no',
  paid: 'yes|no',
  visible: 'yes|no',
  accepts: 'yes|no',
};
export function choices(section: string, k: string) {
  if (k === 'status')
    return section === 'enquiries'
      ? 'new|contacted|awaiting_owner_response|availability_confirmed|cancelled|closed|converted'
      : section === 'finance'
        ? 'received|pending|failed|processing|paid|on_hold|posted|refunded'
        : section === 'bookings'
          ? 'draft|awaiting_confirmation|confirmed|active|completed|cancelled'
          : section === 'fleet'
            ? 'submitted|under_review|approved|more_info_required|published|inactive|rejected|archived'
            : 'active|inactive';
  if (k === 'collector') return 'moveon|owner';
  if (k === 'kind')
    return section === 'calendar'
      ? 'owner|maintenance|inspection|hold'
      : 'advance|balance|deposit|additional|charge|discount|deduction|deposit_refund|refund|payout|owner_remittance|cancellation_settlement|reversal|commission|owner_adjustment';
  if (k.endsWith('Rule')) return 'percent|fixed';
  if (section === 'content' && k === 'name')
    return 'Homepage|How It Works|FAQ|Contact|Terms & Conditions|Privacy Policy';
  if ((section === 'locations' || section === 'owners') && k === 'state') return INDIAN_STATES;
  return options[k];
}
const currency =
  'amount balance rent owner commission tax deposit advance charges discount due held paid collected payout payable ownerReceivable ownerShare ownerFee fee serviceRevenue unitPrice unitOwner deductions depositDue depositRefunded depositCollected refunds'.split(
    ' ',
  );
export function show(k: string, v: unknown): string {
  if (v == null || v === '') return '—';
  if (typeof v === 'number' && currency.includes(k)) return money(v);
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (Array.isArray(v)) return v.map((x) => show(k, x)).join(' · ');
  if (typeof v === 'object')
    return Object.entries(v)
      .map(([key, x]) => human(key) + ' ' + show(k === 'prices' ? 'amount' : key, x))
      .join(' · ');
  if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v))
    return new Date(v).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  return String(v);
}
export function csv(rows: Item[], section: string) {
  const keys = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  const quote = (text: string) =>
    '"' + (/^[\s]*[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"';
  const lines = [
    keys.map(quote).join(','),
    ...rows.map((r) => keys.map((k) => quote(show(k, r[k]))).join(',')),
  ];
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }));
  link.download = section + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
