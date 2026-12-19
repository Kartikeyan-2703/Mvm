import { directory, listingRules } from './directory.mjs';
import { randomBytes } from 'node:crypto';
import { isDeepStrictEqual as same } from 'node:util';
import { lockedTerms } from '../shared/corrections.ts';
import { hash, isUuid, session } from './uploads.mjs';
import { ensure } from './errors.mjs';
import { only, validate, insert, attach, vehicleColumns, ownerColumns } from './submissions.mjs';

export async function issueLink(q, id, admin, ratesOnly = false) {
  const token = randomBytes(32).toString('hex');
  await q(
    'UPDATE moveon.edit_tokens SET revoked_at=clock_timestamp() WHERE listing_id=$1 AND revoked_at IS NULL',
    id,
  );
  await q(
    "INSERT INTO moveon.edit_tokens(token_hash,listing_id,issued_by,rates_only,expires_at) VALUES($1,$2,$3,$4,now()+coalesce((SELECT nullif(data->>'linkDays','')::int FROM moveon.operations WHERE section='settings'),7)*interval '1 day')",
    hash(token),
    id,
    admin,
    ratesOnly,
  );
  return token;
}
const invalid =
  'This private link has expired, was used or replaced, or belongs to another request. Ask Moveon for a new link.';
async function authorize(tx, id, token) {
  ensure(isUuid(id) && typeof token === 'string' && /^[a-f0-9]{64}$/.test(token), 410, invalid);
  // All link operations lock the listing first, including renewal and rejection.
  const {
    rows: [listing],
  } = await tx.query(
    "SELECT status,reference,revision,owner_id,coalesce(respondent_id,owner_id) AS respondent FROM moveon.listings WHERE id=$1 AND status IN ('more_info_required','approved','published','inactive') FOR UPDATE",
    [id],
  );
  ensure(listing, 410, invalid);
  const access = await tx.query(
    'SELECT rates_only FROM moveon.edit_tokens WHERE listing_id=$1 AND token_hash=$2 AND revoked_at IS NULL AND expires_at>clock_timestamp()',
    [id, hash(token)],
  );
  ensure(
    access.rows.length && access.rows[0].rates_only === (listing.status !== 'more_info_required'),
    410,
    invalid,
  );
  return listing;
}

const activeFiles = ` FROM moveon.files f JOIN moveon.upload_sessions s ON f.session_id=s.id
 WHERE s.listing_id=$1 AND f.deleted_at IS NULL AND f.superseded_at IS NULL`;
export async function answers(tx, id, listing) {
  const one = async (sql, param = id) => (await tx.query(sql, [param])).rows[0];
  // PostgreSQL JSON preserves numeric, enum-array and local date values.
  const { data: vehicle } = await one(
    'SELECT json_strip_nulls(row_to_json(v)) data FROM (SELECT ' +
      vehicleColumns.join(',') +
      ' FROM moveon.listings WHERE id=$1) v',
  );
  const { data: owner } = await one(
    'SELECT json_strip_nulls(row_to_json(o)) data FROM (SELECT ' +
      ownerColumns.join(',') +
      ' FROM moveon.owners WHERE id=$1) o',
    listing.respondent,
  );
  const { rates } = await one(
    "SELECT json_object_agg(period,coalesce(to_json(owner_paise),to_json('quote'::text))) rates FROM moveon.rates WHERE listing_id=$1",
  );
  const { rows } = await tx.query(
    `SELECT f.id AS "uploadId",f.display_name AS name,u.mime AS type,u.bytes AS size,f.kind,f.cover,f.document_type,f.expiry::text
 FROM moveon.upload_slots u JOIN moveon.files f ON f.id=u.id JOIN moveon.upload_sessions s ON f.session_id=s.id
 WHERE s.listing_id=$1 AND f.deleted_at IS NULL AND f.superseded_at IS NULL ORDER BY f.position,f.id`,
    [id],
  );
  const photos = [],
    documents = [];
  for (const { kind, ...file } of rows) (kind === 'photo' ? photos : documents).push(file);
  return { owner, vehicle, rates, photos, documents };
}

export async function reconcile(tx, id, sessionId, prior, data, changes) {
  const retained = new Set();
  for (const kind of ['photos', 'documents']) {
    const files = data[kind] ?? [];
    const before = prior[kind];
    for (const [position, file] of files.entries()) {
      const old = before.find((f) => f.uploadId === file.uploadId);
      if (!old) continue; // attach() only accepts fresh uploads from this session
      ensure(
        old.name === file.name && old.type === file.type && old.size === file.size,
        422,
        'Invalid saved file.',
      );
      retained.add(file.uploadId);
      if (kind === 'photos') {
        await tx.query('UPDATE moveon.files SET position=$2,cover=$3 WHERE id=$1', [
          file.uploadId,
          position,
          file.cover,
        ]);
      } else {
        ensure(
          file.document_type === old.document_type && (file.expiry ?? null) === old.expiry,
          422,
          'Replace the document to update its details.',
        );
      }
    }
    const signature = (items) => items.map((f) => [f.uploadId, f.cover ?? false]);
    if (!same(signature(before), signature(files))) changes.push(kind);
    for (const old of before)
      if (!retained.has(old.uploadId)) {
        await tx.query('UPDATE moveon.files SET superseded_at=now() WHERE id=$1', [old.uploadId]);
      }
  }
  await attach(tx, sessionId, data, retained);
  await tx.query('UPDATE moveon.upload_sessions SET listing_id=$1 WHERE id=$2', [id, sessionId]);
}

export function ownerCorrections({ db, storage, challenge, cities }) {
  return async (id, action, body, bearer, res) => {
    const { token, data, revision } = body;
    only(body, ['token', 'data', 'revision', 'turnstile', 'photo']);
    if (action === 'submit') {
      await db.transaction((tx) => authorize(tx, id, token));
      await challenge(body.turnstile);
    }
    return db.transaction(async (tx) => {
      const current = await authorize(tx, id, token);
      if (current.status !== 'more_info_required') {
        const { rows } = await tx.query('SELECT period,owner_paise FROM moveon.rates WHERE listing_id=$1', [
          id,
        ]);
        const rates = Object.fromEntries(
          rows.map((r) => [r.period, r.owner_paise == null ? 'quote' : Number(r.owner_paise)]),
        );
        if (action === 'open')
          return { ratesOnly: true, reference: current.reference, revision: current.revision, rates };
        ensure(
          action === 'submit' && current.revision === revision,
          409,
          'This rate link has changed. Reload before submitting.',
        );
        only(data, ['rates']);
        only(data.rates, Object.keys(rates));
        ensure(
          same(Object.keys(rates).sort(), Object.keys(data.rates).sort()),
          422,
          'Correct only the offered periods.',
        );
        for (const [period, value] of Object.entries(data.rates)) {
          ensure(
            (Number.isSafeInteger(value) && value >= 0) || (value === 'quote' && rates[period] === 'quote'),
            422,
            'Use a valid numeric rate.',
          );
        }
        ensure(!same(rates, data.rates), 422, 'Change at least one rate.');
        await updateRates(tx, id, rates, data.rates);
        await tx.query('UPDATE moveon.listings SET revision=revision+1 WHERE id=$1', [id]);
        await tx.query(
          'UPDATE moveon.edit_tokens SET revoked_at=clock_timestamp() WHERE listing_id=$1 AND revoked_at IS NULL',
          [id],
        );
        await tx.query('INSERT INTO moveon.notifications(listing_id) VALUES($1)', [id]);
        return { reference: current.reference };
      }
      if (action === 'photo') {
        ensure(isUuid(body.photo), 404);
        const {
          rows: [file],
        } = await tx.query('SELECT f.processed_key' + activeFiles + " AND f.kind='photo' AND f.id=$2", [
          id,
          body.photo,
        ]);
        ensure(file, 404, 'Photo unavailable.');
        const image = await storage.read(file.processed_key);
        res.setHeader('Content-Type', 'image/jpeg');
        return image;
      }
      const prior = await answers(tx, id, current);
      if (action === 'open') {
        const {
          rows: [reason],
        } = await tx.query(
          "SELECT note FROM moveon.status_history WHERE listing_id=$1 AND new_status='more_info_required' ORDER BY id DESC LIMIT 1",
          [id],
        );
        return { reference: current.reference, revision: current.revision, reason: reason.note, ...prior };
      }
      ensure(current.revision === revision, 409, 'This request changed. Reload your link before editing.');
      const active = await session(tx, bearer);
      validate(data, cities, listingRules(await directory(tx), cities));
      ensure(
        lockedTerms.every((k) => (prior.vehicle[k] ?? null) === (data.vehicle[k] ?? null)),
        422,
        'Pricing cannot be changed with an edit link.',
      );
      const changes = [];
      if (!same(prior.rates, data.rates)) {
        await updateRates(tx, id, prior.rates, data.rates);
        changes.push('owner rates');
      }
      for (const [group, columns] of [
        ['owner', ownerColumns],
        ['vehicle', vehicleColumns],
      ]) {
        for (const key of columns)
          if (!same(prior[group][key] ?? null, data[group][key] ?? null)) changes.push(group + '.' + key);
      }
      // Never mutate a shared owner profile through a single listing link.
      let ownerId = current.owner_id,
        respondent = current.respondent;
      if (changes.some((k) => k.startsWith('owner.'))) {
        respondent = (await insert(tx, 'owners', ownerColumns, data.owner)).id;
        ownerId = respondent;
      }
      const allowed = vehicleColumns.filter((k) => !lockedTerms.includes(k));
      const assignments = allowed.map(
        (k, i) => k + '=$' + (i + 4) + (k === 'preferred_periods' ? '::text[]::moveon.period[]' : ''),
      );
      await tx.query(
        'UPDATE moveon.listings SET owner_id=$2,respondent_id=$3,revision=revision+1,submitted_at=now(),' +
          assignments.join(',') +
          ' WHERE id=$1',
        [id, ownerId, respondent, ...allowed.map((k) => data.vehicle[k] ?? null)],
      );
      await reconcile(tx, id, active.id, prior, data, changes);
      await tx.query("SELECT moveon.transition($1,'submitted',NULL,$2)", [
        id,
        changes.length ? 'Owner corrected ' + changes.join(', ') : 'Owner confirmed existing answers',
      ]);
      return { reference: current.reference };
    });
  };
}

export async function updateRates(tx, id, before, after) {
  for (const period of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const old = before[period],
      next = after[period];
    if (old === next) continue;
    const amount = Number.isSafeInteger(next) ? next : null;
    if (next === undefined) {
      const removed = await tx.query(
        'DELETE FROM moveon.rates WHERE listing_id=$1 AND period=$2 AND customer_paise IS NULL AND commission_type IS NULL RETURNING period',
        [id, period],
      );
      ensure(removed.rows.length, 422, 'Ask Moveon to remove a previously priced period.');
    } else if (old === undefined) {
      await tx.query(
        'INSERT INTO moveon.rates(listing_id,period,owner_paise,quote_required,needs_recheck) VALUES($1,$2,$3,$4,true)',
        [id, period, amount, next === 'quote'],
      );
    } else {
      await tx.query(
        'UPDATE moveon.rates SET owner_paise=$3,needs_recheck=true WHERE listing_id=$1 AND period=$2',
        [id, period, amount],
      );
    }
    await tx.query(
      'INSERT INTO moveon.rate_changes(listing_id,period,old_paise,new_paise) VALUES($1,$2,$3,$4)',
      [id, period, Number.isSafeInteger(old) ? old : null, amount],
    );
  }
}
