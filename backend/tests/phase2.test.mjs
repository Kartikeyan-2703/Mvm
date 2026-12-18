import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { submission } from './fixture.mjs';
import { startLocal } from '../local.mjs';
import { testTurnstile } from '../turnstile.mjs';
import { connectDatabase } from '../database.mjs';
import { localStorageAdapter } from '../storage.mjs';
import { inspectFile } from '../verify-file.mjs';
import {localAdminAuth} from '../admin-auth.mjs';
import {testAdmin} from './admin.mjs';

test('Phone JPEG orientation 6 rotates pixels clockwise before stripping EXIF', async () => {
  const phone = await sharp({ create: { width: 160, height: 80, channels: 3, background: 'blue' } })
    .composite([{ input: { create: { width: 80, height: 80, channels: 3, background: 'red' } }, left: 0, top: 0 }])
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  assert.equal((await sharp(phone).metadata()).orientation, 6);
  const out = sharp(await inspectFile({ kind: 'photos', mime: 'image/jpeg', bytes: phone.length }, phone));
  const meta = await out.metadata();
  assert.deepEqual([meta.width, meta.height, meta.exif, meta.orientation], [80, 160, undefined, undefined]);
  const pixels = await out.raw().toBuffer();
  assert.ok(pixels[0] > 220 && pixels.at(-1) > 220); // Red above blue.
});

test('Production refuses local adapters', async () => {
  const prev = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    assert.throws(() => testTurnstile(), /restricted/);
    assert.throws(() => localAdminAuth(), /restricted/);
    await assert.rejects(connectDatabase(), /restricted/);
    await assert.rejects(localStorageAdapter('ignored'), /restricted/);
    await assert.rejects(startLocal(), /restricted/);
  } finally {
    if (prev == null) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prev;
  }
});

test('Siteverify adapter fails closed on missing, rejected and unavailable challenges', async () => {
  const reject = testTurnstile(async () => Response.json({ success: false }));
  await assert.rejects(reject(''), { status: 403 });
  await assert.rejects(reject('invalid'), { status: 403 });
  await assert.rejects(reject('XXXX.DUMMY.TOKEN.XXXX'), { status: 403 });
  await assert.rejects(
    testTurnstile(async () => {
      throw new Error();
    })('XXXX.DUMMY.TOKEN.XXXX'),
    { status: 503 },
  );
});

test('Local listing HTTP flow', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'moveon-test-'));
  const privateDir = join(root, '.storage', 'private');
  const used = new Set();
  // Model single-use tokens for the API suite. Cloudflare's real dummy widget
  // always emits the same token, so test its transport separately.
  const verify = testTurnstile(async (url, { body }) => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(body.get('response'), 'XXXX.DUMMY.TOKEN.XXXX');
    return Response.json({ success: true, hostname: 'example.com' });
  });
  const challenge = async (token) => {
    if (used.has(token)) return verify('');
    used.add(token);
    return verify('XXXX.DUMMY.TOKEN.XXXX');
  };
  let app = await startLocal(root, challenge);
  t.after(() => app.close());
  const sql = async (q, args = []) => (await app.db.query(q, args)).rows;
  let token;
  const key = crypto.randomUUID();
  const fresh = () => crypto.randomUUID();
  const post = async (path, body, status = 200, auth = token, k = key) => {
    const res = await fetch(app.origin + '/api/' + path, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ' + auth,
        'idempotency-key': k,
      },
      body: JSON.stringify(body),
    });
    const result = await res.json();
    assert.equal(res.status, status, path + ' ' + JSON.stringify(result));
    return result;
  };
  const begin = async (challenge = fresh()) =>
    (await post('upload-sessions', { turnstile: challenge })).session;
  const put = async (slot, bytes, type, status = 200) => {
    const res = await fetch(app.origin + slot.url, {
      method: 'PUT',
      headers: { 'content-type': type },
      body: bytes,
    });
    assert.equal(res.status, status, await res.text());
  };
  const photo = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#174c3c' } })
    .withExif({
      IFD3: {
        GPSLatitudeRef: 'N',
        GPSLatitude: '13/1 2/1 3/1',
        GPSLongitudeRef: 'E',
        GPSLongitude: '80/1 3/1 2/1',
      },
    })
    .jpeg()
    .toBuffer();
  const pdf = await PDFDocument.create();
  pdf.addPage();
  const doc = Buffer.from(await pdf.save());
  const file = { kind: 'photos', name: 'vehicle.jpg', size: photo.length, type: 'image/jpeg' };
  const turnstile = fresh();
  token = await begin(turnstile);
  const data = submission();
  data.photos = [];
  const send = (status = 200, challenge = fresh(), id = key) =>
    post('listings', { data, turnstile: challenge }, status, token, id);

  await t.test('Only valid sessions can presign, PUT once, and verify their own files', async () => {
    await post('uploads/presign', file, 401, '');
    const slot = await post('uploads/presign', file);
    await put(slot, photo, file.type);
    await put(slot, photo, file.type, 403);
    await post('uploads/verify', slot, 404, await begin());
    const wrong = await post('uploads/presign', file);
    await put(wrong, photo.subarray(1), file.type, 422);
    const other = await post('uploads/presign', file);
    await put(other, photo, 'image/png', 422);
    const expired = await begin();
    const old = await post('uploads/presign', file, 200, expired);
    await sql(
      "UPDATE moveon.upload_sessions SET created_at=now()-interval '2 hours', expires_at=now()-interval '1 hour' WHERE id=(SELECT session_id FROM moveon.upload_slots WHERE id=$1)",
      [old.id],
    );
    await post('uploads/presign', file, 401, expired);
    await put(old, photo, file.type, 403);
    await post('uploads/verify', old, 401, expired);
    await post('listings', { data, turnstile: fresh() }, 401, expired);
  });
  await t.test('Reject renamed executable, malformed PDF and 11 MiB file', async () => {
    for (const [type, kind, name, bytes] of [
      ['image/jpeg', 'photos', 'fake.jpg', Buffer.from('MZ executable')],
      ['application/pdf', 'documents', 'fake.pdf', Buffer.from('%PDF-1.7\ninvalid')],
    ]) {
      const slot = await post('uploads/presign', { kind, type, name, size: bytes.length });
      await put(slot, bytes, type);
      await post('uploads/verify', slot, 422);
    }
    const huge = Buffer.alloc(11 * 1024 * 1024);
    await post('uploads/presign', { ...file, size: huge.length }, 413);
    await put(await post('uploads/presign', file), huge, file.type, 413);
  });
  await t.test('Three photos verified and resized with GPS and EXIF removed, one PDF verified', async () => {
    const exif = (await sharp(photo).metadata()).exif;
    assert.ok(exif.includes(Buffer.from('25880400', 'hex'))); // little-endian GPS IFD pointer
    for (let i = 0; i < 4; i++) {
      const meta =
        i < 3
          ? { ...file, name: i + '.jpg' }
          : { name: 'proof.pdf', kind: 'documents', type: 'application/pdf', size: doc.length };
      const slot = await post('uploads/presign', meta);
      await put(slot, i < 3 ? photo : doc, meta.type);
      await post('uploads/verify', slot);
      await post('uploads/verify', slot);
      if (i < 3) {
        const info = await sharp(join(privateDir, slot.id + '.jpg')).metadata();
        assert.equal(info.width, 1920);
        assert.equal(info.height, 960);
        assert.equal(info.exif, undefined);
        assert.ok(!(await readdir(privateDir)).includes(slot.id + '.raw'));
        data.photos.push({ ...meta, cover: i === 0, uploadId: slot.id });
      } else data.documents.push({ ...meta, uploadId: slot.id, document_type: 'ownership' });
    }
  });
  await t.test('Server checks conditional answers, verified IDs, metadata and fresh Turnstile', async () => {
    await send(403, turnstile);
    const valid = structuredClone(data);
    for (const change of [
      () => delete data.vehicle.generator_kva,
      () => delete data.vehicle.serving_windows,
      () => {
        data.vehicle.inspection = true;
      },
      () => {
        data.owner.owner_type = 'business';
      },
      () => {
        data.vehicle.customer_paise = 1;
      },
      () => {
        data.photos[1].uploadId = fresh();
      },
      () => {
        data.documents[0].name = 'swapped.pdf';
      },
      () => {
        data.photos[1].uploadId = data.photos[0].uploadId;
      },
    ]) {
      change();
      await send(422);
      Object.assign(data, structuredClone(valid));
    }
    await post('listings', { data, turnstile: fresh() }, 422, await begin());
    assert.equal((await sql('SELECT * FROM moveon.owners')).length, 0);
  });
  let receipt;
  await t.test(
    'Two concurrent submissions create a single private listing and one notification',
    async () => {
      // Isolate the success path from the invalid submissions' per-minute limit.
      // Verified uploads and their bearer session must also survive this restart.
      await app.close();
      app = await startLocal(root, challenge);
      const [a, b] = await Promise.all([send(), send()]);
      assert.deepEqual(a, b);
      assert.match(a.reference, /^MOV-LST-\d+$/);
      assert.deepEqual(Object.keys(a), ['reference']);
      receipt = a;
      await send(409, fresh(), fresh());
      await post('uploads/presign', file, 409);
      assert.equal((await sql('SELECT * FROM moveon.notifications')).length, 1);
      assert.equal((await sql('SELECT * FROM moveon.consents')).length, 4);
      assert.equal((await sql('SELECT * FROM moveon.published_vehicles')).length, 0);
    },
  );
  await t.test(
    'Restart reopens the submitted request and all four files. Document has no GET route',
    async () => {
      await app.close();
      app = await startLocal(root, challenge);
      assert.deepEqual(await send(), receipt);
      assert.deepEqual(await sql('SELECT reference,status FROM moveon.listings'), [
        { ...receipt, status: 'submitted' },
      ]);
      const files = await sql('SELECT * FROM moveon.files');
      assert.equal(files.length, 4);
      for (const f of files) {
        assert.equal(f.public_key, null);
        const bytes = await readFile(join(privateDir, f.private_key));
        assert.equal(bytes.length, Number(f.byte_count));
        if (f.kind === 'document') {
          assert.deepEqual(bytes, doc);
          for (const path of [
            '/' + f.private_key,
            '/private/' + f.private_key,
            '/published/' + f.private_key,
            '/api/files/' + f.id,
            '/local-uploads/' + f.id,
            '/backend/.storage/private/' + f.private_key,
          ]) {
            assert.equal((await fetch(app.origin + path)).status, 404);
          }
        }
      }
      assert.deepEqual(await readdir(join(root, '.storage', 'published')), []);
    },
  );
  await t.test('Session creation throttles after ten requests per minute', async () => {
    for (let i = 0; i < 10; i++) await begin();
    await post('upload-sessions', { turnstile: fresh() }, 429);
  });
  await t.test('Presign and final submission enforce independent request limits', async () => {
    // One legitimate submission replay was made after restarting.
    for (let i = 0; i < 11; i++) await post('listings', {}, 401, '');
    await post('listings', {}, 429, '');
    for (let i = 0; i < 60; i++) await post('uploads/presign', file, 401, '');
    await post('uploads/presign', file, 429, '');
  });
  await app.close();
  let clock=Date.now();
  const auth=localAdminAuth(()=>clock);
  app=await startLocal(root,challenge,auth);
  await testAdmin(t,app,auth.code,()=>{clock+=300001;});
});
