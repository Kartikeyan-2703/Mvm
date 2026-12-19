import { directory, listingRules } from './directory.mjs';
import { timingSafeEqual } from 'node:crypto';
import { getCitiesOfState } from '@countrystatecity/countries-browser';
import { POPULAR_CITIES } from '../src/data/citiesData.ts';
import { consentKeys, validateSubmission } from '../shared/listingValidation.ts';
import { hash, session, isUuid } from './uploads.mjs';
import { ensure, RequestError } from './errors.mjs';

const ownerColumns =
  `full_name owner_type business_name business_contact mobile whatsapp email contact_preference
 address city state pin`.split(/\s+/);
const vehicleColumns = `title category style summary description manufacture_year condition ownership
 registration_applicable registration_number make_model operational operational_explanation length width height
 dimension_unit weight_kg interior_layout seating seating_description restrictions equipment equipment_other
 equipment_condition equipment_notes serving_windows exclusions excluded_appliances electrical power_sources
 voltage generator_kva outlets electrical_notes fresh_tank fresh_litres waste_tank waste_litres external_water
 drainage water_notes deposit_paise min_duration min_unit max_duration max_unit negotiable delivery_charge
 delivery_paise setup_paise other_charges taxes city pickup_address pin availability available_from preferred_periods
 event_use business_use delivery pickup delivery_radius_km availability_notes inspection inspection_locality
 defects maintenance special_conditions additional_info`.split(/\s+/);
const optionalText = [
  'style',
  'make_model',
  'interior_layout',
  'seating_description',
  'restrictions',
  'equipment_other',
  'equipment_notes',
  'electrical_notes',
  'drainage',
  'water_notes',
  'other_charges',
  'availability_notes',
  'maintenance',
  'special_conditions',
  'additional_info',
];

function only(input, columns) {
  ensure(
    input &&
      typeof input === 'object' &&
      !Array.isArray(input) &&
      Object.keys(input).every((k) => columns.includes(k)),
    422,
    'Unrecognized submission fields.',
  );
}

function validate(data, cities, custom = {}) {
  const rules = {
    supportedLocation: (city, state = 'Tamil Nadu') =>
      state === 'Tamil Nadu' && cities.has(city.toLowerCase()),
    currentYear: new Date().getFullYear(),
    ...custom,
  };
  const errors = validateSubmission(data, rules);
  if (Object.keys(errors).length) throw new RequestError(422, 'Check the indicated fields.', errors);
  only(data, ['owner', 'vehicle', 'rates', 'consents', 'photos', 'documents']);
  const { owner, vehicle: v } = data;
  only(owner, ownerColumns);
  only(v, vehicleColumns);
  only(data.consents, consentKeys);
  ensure(!optionalText.some((k) => v[k] != null && typeof v[k] !== 'string'), 422);
  ensure(v.seating == null || typeof v.seating === 'boolean', 422);
  const hidden = [
    [owner.owner_type !== 'business', owner.business_name, owner.business_contact],
    [v.operational, v.operational_explanation],
    [!v.inspection, v.inspection_locality],
    [!v.exclusions, v.excluded_appliances],
    [!v.seating, v.seating_description],
    [!v.electrical, v.voltage, v.outlets, v.electrical_notes],
    [!v.equipment.some((k) => k.startsWith('other_')), v.equipment_other],
  ];
  ensure(
    !hidden.some(([hide, ...values]) => hide && values.some((x) => x != null)),
    422,
    'Unexpected conditional field.',
  );
}

// Column names come exclusively from the fixed allowlists above.
async function insert(tx, table, columns, values) {
  const params = columns.map(
    (key, i) => '$' + (i + 1) + (key === 'preferred_periods' ? '::text[]::moveon.period[]' : ''),
  );
  const sql =
    'INSERT INTO moveon.' +
    table +
    ' (' +
    columns.join(',') +
    ') VALUES (' +
    params.join(',') +
    ') RETURNING id' +
    (table === 'listings' ? ',reference' : '');
  return (
    await tx.query(
      sql,
      columns.map((k) => values[k] ?? null),
    )
  ).rows[0];
}

async function attach(tx, sessionId, data, retained = new Set()) {
  const seen = new Set();
  for (const kind of ['photos', 'documents']) {
    const photo = kind === 'photos';
    for (const [position, file] of (data[kind] ?? []).entries()) {
      ensure(isUuid(file.uploadId) && !seen.has(file.uploadId), 422, 'Select distinct verified files.');
      seen.add(file.uploadId);
      ensure(photo ? typeof file.cover === 'boolean' : !file.cover, 422);
      if (retained.has(file.uploadId)) continue;
      const result = await tx.query(
        `INSERT INTO moveon.files
        (id,session_id,private_key,display_name,kind,content_type,byte_count,verified_at,processed_key,
        position,cover,document_type,expiry)
        SELECT id,session_id,storage_key,name,CASE WHEN kind='photos' THEN 'photo' ELSE 'document' END,
          CASE WHEN kind='photos' THEN 'image/jpeg' ELSE mime END,stored_bytes,verified_at,
          CASE WHEN kind='photos' THEN storage_key END,$7,$8,$9,$10
        FROM moveon.upload_slots WHERE session_id=$1 AND id=$2 AND verified_at IS NOT NULL
          AND kind=$3 AND name=$4 AND mime=$5 AND bytes=$6 RETURNING id`,
        [
          sessionId,
          file.uploadId,
          kind,
          file.name,
          file.type,
          file.size,
          photo ? position : null,
          photo && file.cover,
          photo ? null : file.document_type,
          photo ? null : (file.expiry ?? null),
        ],
      );
      ensure(result.rows.length === 1, 422, 'Select only verified files from this session.');
    }
  }
}

function fingerprint(data) {
  // Object field order is immaterial. Photo order is significant.
  return hash(
    JSON.stringify(data, (_, value) =>
      value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)))
        : value,
    ),
  );
}

export async function cityDirectory() {
  const directory = await getCitiesOfState('IN', 'TN');
  const cities = new Set(
    [...directory, ...POPULAR_CITIES.filter((c) => c.state === 'Tamil Nadu')]
      .map((c) => c.name.toLowerCase())
      .concat(['trichy', 'tiruchirappalli']),
  );
  return cities;
}
export async function createSubmit(db, challenge, cities = undefined) {
  cities ??= await cityDirectory();
  return async function submit(token, key, { data, turnstile }, draft) {
    ensure(isUuid(key), 400, 'A valid idempotency key is required.');
    await session(db, token, true);
    const dir = await directory(db);
    validate(data, cities, listingRules(dir, cities));
    await challenge(turnstile);
    const digest = fingerprint(data);
    return db.transaction(async (tx) => {
      const active = await session(tx, token, true);
      const existing = (
        await tx.query('SELECT id,reference FROM moveon.listings WHERE idempotency_key=$1', [key])
      ).rows[0];
      if (existing || active.listing_id) {
        ensure(
          existing &&
            existing.id === active.listing_id &&
            active.request_hash &&
            timingSafeEqual(active.request_hash, digest),
          409,
          'This request was already submitted with different details.',
        );
        return { reference: existing.reference };
      }
      if (draft) {
        const locked = await tx.query(
          "SELECT id FROM moveon.operations WHERE id=$1 AND section='drafts' AND revision=$2 AND status='draft' FOR UPDATE",
          [draft.id, draft.revision],
        );
        ensure(locked.rows.length, 409, 'This record was already changed. Reload before continuing.');
        await tx.query(
          "SELECT set_config('moveon.actor',$1,true),set_config('moveon.action','Submit draft',true)",
          [draft.admin],
        );
      }
      const owner = await insert(tx, 'owners', ownerColumns, data.owner);
      const listing = await insert(tx, 'listings', [...vehicleColumns, 'owner_id', 'idempotency_key'], {
        ...data.vehicle,
        owner_id: owner.id,
        idempotency_key: key,
      });
      if (draft)
        await tx.query(
          "UPDATE moveon.operations SET status='submitted',listing_id=$2,revision=revision+1 WHERE id=$1",
          [draft.id, listing.id],
        );
      for (const [period, amount] of Object.entries(data.rates)) {
        await tx.query(
          'INSERT INTO moveon.rates(listing_id,period,owner_paise,quote_required) VALUES($1,$2,$3,$4)',
          [listing.id, period, amount === 'quote' ? null : amount, amount === 'quote'],
        );
      }
      for (const kind of consentKeys) {
        await tx.query('INSERT INTO moveon.consents(listing_id,kind,policy_version) VALUES($1,$2,$3)', [
          listing.id,
          kind,
          dir.content[{ terms: 'Terms & Conditions', privacy: 'Privacy Policy' }[kind]]?.id ||
            'local-draft-v1',
        ]);
      }
      await attach(tx, active.id, data);
      await tx.query('UPDATE moveon.upload_sessions SET listing_id=$2,request_hash=$3 WHERE id=$1', [
        active.id,
        listing.id,
        digest,
      ]);
      return { reference: listing.reference };
    });
  };
}

export { only, validate, insert, attach, vehicleColumns, ownerColumns };
