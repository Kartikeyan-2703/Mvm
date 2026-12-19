import {
  allowed,
  conditions,
  consentKeys,
  equipment,
  ownerTypes,
  parsePaise,
  periods,
  preferences,
  sources,
  units,
} from '../../../../shared/listingValidation';

export type Answers = Record<string, string | string[]>;
export const steps = [
  'Owner',
  'Vehicle & size',
  'Equipment & utilities',
  'Price & availability',
  'Photos & documents',
  'Review & submit',
];
export const headings = [
  'Tell us about yourself',
  'Introduce your vehicle',
  'What’s on board?',
  'Set your rental terms',
  'Show us your vehicle',
  'Review your listing',
];
export const consentLabels: Record<string, string> = {
  terms: 'I accept the Terms & Conditions.',
  privacy: 'I acknowledge the Privacy Policy.',
  accuracy_authority: 'The information is accurate and I have authority to list this vehicle.',
  contact: 'Moveon may contact me about this listing.',
};
const labels: Record<string, string> = {
  truck: 'Food truck',
  cart: 'Food cart',
  trailer: 'Food trailer',
  self: 'Self-owned',
  company: 'Company-owned',
  leased_authorized: 'Leased with written rental authorization',
  whatsapp: 'WhatsApp',
  ft: 'Feet',
  m: 'Metres',
  from_date: 'From a date',
  now: 'Available now',
  contact: 'Contact to confirm',
  unconfirmed: 'To be confirmed',
  external: 'External supply',
  fixed: 'Fixed amount',
  unavailable: 'Not available',
  burner: 'Gas stove / burner',
  range: 'Commercial range',
  fryer: 'Deep fryer',
  griddle: 'Griddle / tawa',
  cabinets: 'Dry storage cabinets',
  prep_counter: 'Stainless steel prep counter',
  exhaust: 'Exhaust hood / chimney',
  handwashing: 'Handwashing facility',
  extinguisher: 'Fire extinguisher',
  first_aid: 'First-aid kit',
  identity: 'Owner identity proof',
  ownership: 'Ownership proof',
  rc: 'Vehicle RC',
  business: 'Business registration',
  authorization: 'Written authorization',
  permit: 'Permit / licence',
  other: 'Other supporting document',
};
export function caption(value: string) {
  return labels[value] ?? (value.charAt(0).toUpperCase() + value.slice(1)).replaceAll('_', ' ');
}

type Control =
  'text' | 'tel' | 'email' | 'number' | 'money' | 'date' | 'yesno' | 'multi' | 'select' | 'area' | 'city';
export interface Field {
  path: string;
  label: string;
  type: Control;
  options?: string[];
  optional?: boolean;
  hint?: string;
}
export interface Section {
  title: string;
  fields: Field[];
  hint?: string;
}
export function sections(
  a: Answers,
  cities: string[],
  categories = allowed.category,
  included = equipment,
  states = ['Tamil Nadu'],
): Section[][] {
  const f = (
    key: string,
    label: string,
    type: Control = 'text',
    options?: string[],
    optional = false,
    hint?: string,
  ): Field => ({ path: key.includes('.') ? key : 'vehicle.' + key, label, type, options, optional, hint });
  const select = (key: string, label: string, options: string[], optional = false) =>
    f(key, label, 'select', options, optional);
  const yes = (key: string, label: string) => f(key, label, 'yesno', ['yes', 'no']);
  const notes = (key: string, label: string) => f(key, label, 'area', undefined, true);
  const num = (key: string, label: string, optional = false) => f(key, label, 'number', undefined, optional);
  const cash = (key: string, label: string, optional = false) => f(key, label, 'money', undefined, optional);
  const v = (key: string) => a['vehicle.' + key];
  const section = (title: string, fields: Field[], hint?: string) => ({ title, fields, hint });
  return [
    [
      section(
        'Contact details',
        [
          f('owner.full_name', 'Full name'),
          select('owner.owner_type', 'Owner type', ownerTypes),
          ...(a['owner.owner_type'] === 'business'
            ? [
                f('owner.business_name', 'Business name'),
                f('owner.business_contact', 'Business contact details'),
              ]
            : []),
          f('owner.mobile', 'Mobile number', 'tel'),
          f('owner.whatsapp', 'WhatsApp number', 'tel'),
          f('owner.email', 'Email address', 'email'),
          select('owner.contact_preference', 'Preferred contact', preferences),
        ],
        'Only the Moveon team will see your contact details.',
      ),
      section('Owner address', [
        f('owner.address', 'Address / locality'),
        select('owner.state', 'State', states),
        f('owner.city', 'City', 'city', cities),
        f('owner.pin', 'PIN code'),
      ]),
    ],
    [
      section(
        'Vehicle details',
        [
          f('title', 'Listing title'),
          select('category', 'Vehicle category', categories),
          f('style', 'Style / subcategory', 'text', undefined, true),
          select('condition', 'Vehicle condition', conditions),
          f('summary', 'Short public summary', 'area'),
          f('description', 'Detailed description', 'area'),
          num('manufacture_year', 'Manufacturing year', true),
          f('make_model', 'Make / model', 'text', undefined, true),
          select('ownership', 'Ownership', allowed.ownership),
          yes('registration_applicable', 'Registration applicable?'),
          ...(v('registration_applicable') === 'yes'
            ? [f('registration_number', 'Registration number (private)')]
            : []),
          yes('operational', 'Currently operational?'),
          ...(v('operational') === 'no'
            ? [f('operational_explanation', 'Why is it not operational?', 'area')]
            : []),
        ],
        'Keep phone numbers, registration and addresses out of public text.',
      ),
      section('Size & layout', [
        num('length', 'Length'),
        num('width', 'Width'),
        num('height', 'Height'),
        select('dimension_unit', 'Measurement unit', allowed.dimension_unit),
        num('weight_kg', 'Weight (kg)', true),
        select('seating', 'Customer seating', ['yes', 'no'], true),
        ...(v('seating') === 'yes' ? [notes('seating_description', 'Seating details')] : []),
        notes('interior_layout', 'Interior layout'),
        notes('restrictions', 'Clearance or other restrictions'),
      ]),
    ],
    [
      section(
        'Kitchen & facilities',
        [
          f('equipment', 'Included equipment', 'multi', included, true),
          ...(v('equipment')?.includes('serving_window') ? [num('serving_windows', 'Serving windows')] : []),
          select('equipment_condition', 'Equipment condition', conditions, true),
          ...(included.some((k) => k.startsWith('other_') && v('equipment')?.includes(k))
            ? [notes('equipment_other', 'Other equipment details')]
            : []),
          notes('equipment_notes', 'Equipment notes'),
          yes('exclusions', 'Any excluded appliances?'),
          ...(v('exclusions') === 'yes'
            ? [f('excluded_appliances', 'Which appliances are excluded?', 'area')]
            : []),
        ],
        'Select only what comes with the rental.',
      ),
      section('Electrical setup', [
        yes('electrical', 'Electrical setup available?'),
        ...(v('electrical') === 'yes'
          ? [
              f('power_sources', 'Power sources', 'multi', sources),
              ...(v('power_sources')?.includes('generator')
                ? [num('generator_kva', 'Generator capacity (kVA)')]
                : []),
              num('voltage', 'Voltage (V)', true),
              num('outlets', 'Number of outlets', true),
              notes('electrical_notes', 'Power requirements'),
            ]
          : []),
      ]),
      section('Water & drainage', [
        yes('fresh_tank', 'Fresh-water tank?'),
        ...(v('fresh_tank') === 'yes' ? [num('fresh_litres', 'Fresh water (litres)')] : []),
        yes('waste_tank', 'Wastewater tank?'),
        ...(v('waste_tank') === 'yes' ? [num('waste_litres', 'Wastewater (litres)')] : []),
        yes('external_water', 'External water connection?'),
        notes('drainage', 'Drainage arrangement'),
        notes('water_notes', 'Sanitation notes'),
      ]),
    ],
    [
      section(
        'Your rates in INR',
        periods.map((p) => cash('rates.' + p, caption(p) + ' rate', true)),
        'Offer at least one numeric rate. An event quote alone is not enough.',
      ),
      section('Rental conditions', [
        cash('deposit_paise', 'Security deposit'),
        yes('negotiable', 'Price negotiable?'),
        num('min_duration', 'Minimum duration'),
        select('min_unit', 'Minimum unit', units),
        num('max_duration', 'Maximum duration', true),
        select('max_unit', 'Maximum unit', units, true),
        select('taxes', 'Taxes included?', allowed.taxes),
        cash('setup_paise', 'Setup / installation', true),
        notes('other_charges', 'Other charges'),
      ]),
      section('Location & availability', [
        f('city', 'Vehicle city', 'city', cities),
        f('pin', 'Vehicle PIN code'),
        f('pickup_address', 'Pickup locality / address (private)', 'area'),
        select('availability', 'Availability', allowed.availability),
        ...(v('availability') === 'from_date' ? [f('available_from', 'Available from', 'date')] : []),
        f('preferred_periods', 'Preferred rental types', 'multi', periods),
        yes('event_use', 'Available for events?'),
        yes('business_use', 'Available for business use?'),
        yes('pickup', 'Pickup available?'),
        yes('delivery', 'Delivery available?'),
        ...(v('delivery') === 'yes'
          ? [
              num('delivery_radius_km', 'Delivery radius (km)'),
              select(
                'delivery_charge',
                'Delivery charge',
                allowed.delivery_charge.filter((k) => k !== 'unavailable'),
              ),
              ...(v('delivery_charge') === 'fixed' ? [cash('delivery_paise', 'Delivery amount')] : []),
            ]
          : []),
        notes('availability_notes', 'Seasonal dates or availability notes'),
      ]),
    ],
    [],
    [
      section('Inspection & condition', [
        yes('inspection', 'Available for inspection?'),
        ...(v('inspection') === 'yes' ? [f('inspection_locality', 'Inspection locality')] : []),
        f(
          'defects',
          'Known damage or defects',
          'area',
          undefined,
          false,
          'Enter “None” if there are no known defects.',
        ),
        notes('maintenance', 'Service notes'),
        notes('special_conditions', 'Special rental conditions'),
        notes('additional_info', 'Additional information'),
      ]),
    ],
  ];
}

export function answersWithDefaults(raw: Answers) {
  const a: Answers = { 'owner.state': 'Tamil Nadu', ...raw };
  a['vehicle.city'] ??= a['owner.city'] ?? '';
  a['vehicle.pin'] ??= a['owner.pin'] ?? '';
  if (a.same === 'yes') a['owner.whatsapp'] = a['owner.mobile'] ?? '';
  return a;
}

export function normalize(fields: Field[], a: Answers) {
  const groups: Record<string, Record<string, unknown>> = {
    owner: {},
    vehicle: { power_sources: [], equipment: [] },
    rates: {},
    consents: {},
  };
  for (const f of fields) {
    const [group, key] = f.path.split('.');
    const raw = a[f.path];
    if (f.path === 'rates.event' && a.quote === 'yes') {
      groups.rates.event = 'quote';
      continue;
    }
    if (!raw) continue;
    let value: unknown = raw;
    if (typeof raw === 'string') {
      value = raw.trim();
      if (f.type === 'tel') value = raw.replace(/[\s()-]/g, '');
      if (f.type === 'number') value = Number(raw);
      if (f.type === 'money') value = parsePaise(raw) ?? -1;
      if (f.type === 'yesno' || key === 'seating') value = raw === 'yes';
    }
    groups[group][key] = value;
  }
  if (groups.vehicle.delivery === false) groups.vehicle.delivery_charge = 'unavailable';
  for (const key of consentKeys) groups.consents[key] = a['consents.' + key] === 'yes';
  return groups;
}

export function prefill(edit: import('../../services/listingService').Correction) {
  const answers: Answers = {};
  for (const group of ['owner', 'vehicle', 'rates'] as const) {
    for (const [name, value] of Object.entries(edit[group])) {
      const path = group + '.' + name;
      if (path === 'rates.event' && value === 'quote') answers.quote = 'yes';
      else if (Array.isArray(value)) answers[path] = value;
      else if (typeof value === 'boolean') answers[path] = value ? 'yes' : 'no';
      else if (group === 'rates' || name.endsWith('_paise')) answers[path] = String(Number(value) / 100);
      else answers[path] = String(value);
    }
  }
  return answers;
}
