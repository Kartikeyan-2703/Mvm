import { enquiry, enquiryStates } from '../shared/enquiries.ts';
import { ensure } from './errors.mjs';
import { hash, isUuid } from './uploads.mjs';

export async function receive(db, challenge, key, body, cities) {
  ensure(body && typeof body === 'object' && !Array.isArray(body), 400, 'Invalid request.');
  ensure(isUuid(key), 400, 'Invalid submission key.');
  const result = enquiry(body.data);
  ensure(!result.error, 422, result.error);
  const { data } = result;
  const digest = hash(JSON.stringify(data));
  await challenge(body.turnstile, 'customer_enquiry');
  return db.transaction(async (tx) => {
    const one = async (text, args) => (await tx.query(text, args)).rows[0];
    if (data.city) {
      const managed = await one(
        "SELECT status FROM moveon.operations WHERE section='locations' AND lower(data->>'name')=lower($1)",
        [data.city],
      );
      ensure(managed || cities.has(data.city.toLowerCase()), 422, 'Choose a supported city.');
      ensure(!managed || managed.status === 'active', 422, 'Select an active city.');
    }
    await tx.query('SELECT pg_advisory_xact_lock(4512,hashtext($1))', [key]);
    await tx.query('SELECT pg_advisory_xact_lock(4513,$1)', [digest.readInt32BE()]);
    const previous = await one('SELECT reference,digest FROM moveon.enquiries WHERE request_key=$1', [key]);
    if (previous) {
      ensure(Buffer.from(previous.digest).equals(digest), 409, 'This enquiry key was already used.');
      return { reference: previous.reference };
    }
    const recent = await one(
      "SELECT reference FROM moveon.enquiries WHERE digest=$1 AND created_at>now()-interval '5 minutes'",
      [digest],
    );
    if (recent) return recent;
    let vehicle;
    if (data.source === 'vehicle') {
      ensure(isUuid(data.listing), 422, 'Select a vehicle.');
      vehicle = await one(
        `SELECT l.title,l.city FROM moveon.listings l JOIN moveon.rates r ON r.listing_id=l.id
 WHERE l.id=$1 AND l.status='published' AND r.period=$2 AND (l.available_from IS NULL OR l.available_from<=$3::date) FOR SHARE OF l,r`,
        [data.listing, data.period, data.start],
      );
      ensure(vehicle, 409, 'This vehicle, date or rate is unavailable. Refresh the listing.');
    }
    if (vehicle) data.city = vehicle.city;
    if (data.source === 'event') data.period = 'event';
    return one(
      `INSERT INTO moveon.enquiries(request_key,digest,source,listing_id,listing_title,details)
 VALUES($1,$2,$3,$4,$5,$6) RETURNING reference`,
      [key, digest, data.source, data.listing ?? null, vehicle?.title ?? null, JSON.stringify(data)],
    );
  });
}

export async function inbox(db, admin, id, body) {
  if (!id && body === undefined)
    return (
      await db.query(
        `SELECT id,reference,source,listing_title,details->>'name' AS name,details->>'city' AS city,status,created_at FROM moveon.enquiries ORDER BY created_at DESC,id DESC`,
      )
    ).rows;
  ensure(isUuid(id), 404);
  return db.transaction(async (tx) => {
    const {
      rows: [item],
    } = await tx.query(
      'SELECT id,reference,source,listing_title,details,status,revision,created_at FROM moveon.enquiries WHERE id=$1 FOR UPDATE',
      [id],
    );
    ensure(item, 404);
    if (body !== undefined) {
      await tx.query("SELECT set_config('moveon.actor',$1,true)", [admin]);
      ensure(body && typeof body === 'object' && !Array.isArray(body), 422, 'Invalid update.');
      ensure(item.revision === body.revision, 409, 'Already changed by another admin. Reopen the enquiry.');
      ensure(
        enquiryStates.includes(body.status) && typeof body.note === 'string' && body.note.length <= 2000,
        422,
        'Check the status and note.',
      );
      ensure(
        !['converted', 'closed', 'cancelled'].includes(item.status) && body.status !== 'converted',
        409,
        'Use the enquiry workflow to reopen.',
      );
      if (['closed', 'cancelled'].includes(body.status)) ensure(body.note.trim(), 422, 'Enter a reason.');
      ensure(item.status !== body.status || body.note.trim(), 422, 'Change the status or enter a note.');
      await tx.query(
        'INSERT INTO moveon.enquiry_history(enquiry_id,admin_id,status,note) VALUES($1,$2,$3,$4)',
        [id, admin, body.status, body.note.trim()],
      );
      await tx.query('UPDATE moveon.enquiries SET revision=revision+1,status=$2 WHERE id=$1', [
        id,
        body.status,
      ]);
      item.status = body.status;
      item.revision++;
    }
    return {
      ...item,
      history: (
        await tx.query(
          'SELECT admin_id,status,note,created_at FROM moveon.enquiry_history WHERE enquiry_id=$1 ORDER BY id DESC',
          [id],
        )
      ).rows,
    };
  });
}
