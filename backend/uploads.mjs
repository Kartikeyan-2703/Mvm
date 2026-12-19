import { createHash, randomBytes } from 'node:crypto';
import { uploads, validateFile } from '../shared/listingValidation.ts';
import { ensure } from './errors.mjs';
import { inspectFile } from './verify-file.mjs';

const secret = () => randomBytes(32).toString('hex');
export const hash = (value) => createHash('sha256').update(value).digest();
export const isUuid = (value) =>
  typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(value);

export async function session(db, token, allowSubmitted = false) {
  ensure(typeof token === 'string' && /^[0-9a-f]{64}$/.test(token), 401, 'Upload session required.');
  const { rows } = await db.query(
    `SELECT id, listing_id, request_hash FROM moveon.upload_sessions
    WHERE token_hash=$1 AND expires_at>clock_timestamp() FOR UPDATE`,
    [hash(token)],
  );
  ensure(rows.length, 401, 'Upload session expired. Reload and select your files again.');
  ensure(allowSubmitted || !rows[0].listing_id, 409, 'This upload session has already been submitted.');
  return rows[0];
}

export function createUploads(db, storage, challenge) {
  async function begin(token) {
    await challenge(token);
    const value = secret();
    await db.query(
      `INSERT INTO moveon.upload_sessions(token_hash,expires_at)
      VALUES ($1,now()+interval '1 hour')`,
      [hash(value)],
    );
    return { session: value };
  }

  async function presign(token, file) {
    ensure(['photos', 'documents'].includes(file.kind), 400);
    ensure(
      typeof file.name === 'string' &&
        file.name.trim() &&
        file.name.length <= 255 &&
        !/[\\/]/.test(file.name) &&
        !Array.from(file.name).some((c) => c.charCodeAt(0) < 32),
      400,
      'Invalid filename.',
    );
    const config = (await db.query("SELECT data FROM moveon.operations WHERE section='settings'")).rows[0]
      ?.data;
    ensure(
      file.size <= Math.min(uploads.maxBytes, Number(config?.fileMB || 10) * 1048576),
      413,
      'The file exceeds the upload limit.',
    );
    const valid = validateFile(file.kind, file);
    ensure(valid.type && valid.size, 422, 'Unsupported file type or size.');
    return db.transaction(async (tx) => {
      const { id } = await session(tx, token);
      const ticket = secret();
      const { rows } = await tx.query(
        `INSERT INTO moveon.upload_slots(session_id,kind,name,mime,bytes,ticket_hash,expires_at)
        VALUES ($1,$2,$3,$4,$5,$6,now()+interval '5 minutes') RETURNING id`,
        [id, file.kind, file.name, file.type, file.size, hash(ticket)],
      );
      return { id: rows[0].id, url: storage.uploadUrl(ticket) };
    });
  }

  async function put(ticket, type, length, read) {
    // Claim the capability atomically before accepting any bytes.
    const {
      rows: [slot],
    } = await db.query(
      `UPDATE moveon.upload_slots u SET ticket_hash=NULL
      FROM moveon.upload_sessions s WHERE u.session_id=s.id AND s.listing_id IS NULL
      AND s.expires_at>clock_timestamp() AND u.expires_at>clock_timestamp()
      AND u.ticket_hash=$1 RETURNING u.*`,
      [hash(ticket)],
    );
    ensure(slot, 403, 'Upload URL invalid or expired.');
    ensure(length <= uploads.maxBytes, 413, 'File too large.');
    ensure(type === slot.mime && length === slot.bytes, 422, 'Incorrect upload type or length.');
    const bytes = await read(slot.bytes);
    ensure(bytes.length === slot.bytes, 422, 'Incomplete upload.');
    await storage.create(slot.id + '.raw', bytes);
    await db.query('UPDATE moveon.upload_slots SET received_at=now() WHERE id=$1', [slot.id]);
    return { id: slot.id };
  }

  async function verify(token, id) {
    ensure(isUuid(id));
    const owner = await session(db, token);
    const {
      rows: [slot],
    } = await db.query('SELECT * FROM moveon.upload_slots WHERE id=$1 AND session_id=$2', [id, owner.id]);
    ensure(slot?.received_at, 404, 'Upload unavailable.');
    if (slot.verified_at) return { id };
    const raw = id + '.raw';
    const output = await inspectFile(slot, await storage.read(raw));
    const photo = slot.kind === 'photos';
    const key = photo ? id + '.jpg' : raw;
    if (photo) await storage.create(key, output);
    await db.query(
      `UPDATE moveon.upload_slots SET storage_key=$2,stored_bytes=$3,verified_at=now()
      WHERE id=$1`,
      [id, key, output.length],
    );
    if (photo) await storage.discardTemporary(raw);
    return { id };
  }

  // One image decoder per local process. A rejected file cannot block the queue.
  let tail = Promise.resolve();
  function queuedVerify(token, id) {
    const result = tail.then(() => verify(token, id));
    tail = result.catch(() => {});
    return result;
  }
  return { begin, presign, put, verify: queuedVerify };
}
