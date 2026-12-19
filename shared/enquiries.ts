export const openEnquiryStates = ['new', 'contacted', 'awaiting_owner_response', 'availability_confirmed'] as const;
export const enquiryStates = [
  ...openEnquiryStates,
  'cancelled',
  'closed',
  'following_up',
  'quoted',
] as const;
export const choices = {
  topic: [
    'Vehicle Rental Enquiry',
    'Custom Build & Fabrication (Moveon Builds)',
    'List My Vehicle as Owner',
    'Event Fleet Booking',
  ],
  eventType: [
    'Corporate Event',
    'College Festival',
    'Wedding',
    'Food Festival',
    'Private Party',
    'Exhibition',
  ],
  guests: ['Under 200 guests', '200 – 500 guests', '500 – 1,500 guests', '1,500+ guests'],
  fleet: ['1 Food Truck', '2–3 Food Carts', '1 Mobile Kitchen Trailer', 'Mixed Fleet (3+ Vehicles)'],
  period: ['daily', 'weekly', 'monthly', 'event'],
};
export type Source = 'vehicle' | 'contact' | 'event';
export type Answers = Record<string, string>;
const fields = {
  contact: ['topic', 'city', 'email'],
  vehicle: ['listing', 'period', 'start', 'end'],
  event: ['city', 'start', 'end', 'eventType', 'guests', 'fleet', 'budget'],
};
export function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
}
function date(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
export function enquiry(input: unknown): { error: string } | { data: Answers } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'Invalid enquiry.' };
  const raw = input as Answers;
  if (typeof raw.source !== 'string' || !Object.hasOwn(fields, raw.source))
    return { error: 'Unknown enquiry type.' };
  const keys = ['source', 'name', 'phone', 'message', 'consent', 'email', ...fields[raw.source as Source]];
  if (Object.keys(raw).some((k) => !keys.includes(k))) return { error: 'Unknown enquiry field.' };
  const data: Answers = {};
  for (const key of keys) {
    const value = raw[key] ?? '';
    if (
      typeof value !== 'string' ||
      value.length > (key === 'message' ? 2000 : 150) ||
      Array.from(value).some((c) => c.charCodeAt(0) < 32 && !(key === 'message' && '\n\r\t'.includes(c)))
    )
      return { error: 'Check the length and format of ' + key + '.' };
    data[key] = value.trim();
    if (Object.hasOwn(choices, key) && !choices[key as keyof typeof choices].includes(data[key]))
      return { error: 'Choose a valid ' + key + '.' };
  }
  if (data.consent !== 'yes') return { error: 'Please consent to being contacted.' };
  if (!data.name) return { error: 'Enter your name.' };
  data.phone = data.phone.replace(/[\s()-]/g, '');
  if (!/^\+?[1-9]\d{7,14}$/.test(data.phone)) return { error: 'Enter a valid phone number.' };
  if (!data.phone.startsWith('+')) data.phone = (data.phone.length === 10 ? '+91' : '+') + data.phone;
  if (data.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email))
    return { error: 'Enter a valid email address.' };
  if (data.source === 'contact' && !data.message) return { error: 'Enter a message.' };
  if (data.source !== 'vehicle' && !data.city) return { error: 'Enter a city.' };
  if (data.source !== 'contact' && (!date(data.start) || data.start < today()))
    return { error: 'Choose today or a later date.' };
  if (data.source !== 'contact' && (!date(data.end) || data.end < data.start))
    return { error: 'End date must be on or after the start date.' };
  return { data };
}
