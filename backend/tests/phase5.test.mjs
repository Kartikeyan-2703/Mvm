import { exercise } from './rentals.mjs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import { submission } from './fixture.mjs';
import { startLocal } from '../local.mjs';
import { localAdminAuth } from '../admin-auth.mjs';
import { localStorageAdapter } from '../storage.mjs';
import { cleanupAbandoned } from '../retention.mjs';

test('Private corrections and retention', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'moveon-corrections-'));
  const auth = localAdminAuth();
  const app = await startLocal(root, async (token) => assert.ok(token), auth);
  t.after(() => app.close());
  const { db } = app;
  const storage = await localStorageAdapter(join(root, '.storage'));
  const filePath = (id) => join(root, '.storage', 'private', id);
  const login = await fetch(app.origin + '/api/local-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'review', password: auth.code }),
  });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  let session = '';
  async function api(path, body, status = 200, key = crypto.randomUUID()) {
    const r = await fetch(app.origin + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': key,
        authorization: 'Bearer ' + session,
        cookie: path.startsWith('admin/') ? cookie : '',
      },
      body: JSON.stringify(body),
    });
    const json = r.headers.get('content-type').includes('json') ? await r.json() : await r.arrayBuffer();
    assert.equal(r.status, status, path.split('/')[0] + ' ' + json.message);
    return json;
  }
  async function begin() {
    session = (await api('upload-sessions', { turnstile: 'test' })).session;
  }
  const bytes = await sharp({ create: { width: 100, height: 60, channels: 3, background: '#174c3c' } })
    .jpeg()
    .toBuffer();
  async function upload(kind, verify = true) {
    const meta = { kind, name: 'sample.jpg', size: bytes.length, type: 'image/jpeg' };
    const slot = await api('uploads/presign', meta);
    assert.ok(
      (
        await fetch(app.origin + slot.url, {
          method: 'PUT',
          headers: { 'Content-Type': meta.type },
          body: bytes,
        })
      ).ok,
    );
    if (verify) await api('uploads/verify', { id: slot.id });
    return { ...meta, uploadId: slot.id };
  }
  async function submit() {
    await begin();
    const data = submission();
    for (let i = 0; i < 3; i++) data.photos[i] = { ...(await upload('photos')), cover: i === 0 };
    data.documents = [{ ...(await upload('documents')), document_type: 'ownership' }];
    await api('listings', { data, turnstile: 'test' });
    return (await api('admin/requests'))[0].id;
  }
  const other = await submit(),
    id = await submit();
  const path = 'admin/requests/' + id;
  let d = await api(path);
  const action = async (action, extra = {}, status = 200) => {
    const result = await api(path, { revision: d.listing.revision, action, ...extra }, status);
    if (status === 200) d = result;
  };
  const blocked = () => action('delete_documents', { confirmed: true }, 422);
  const correction = (token, route = 'open', extra = {}, status = 200, target = id) =>
    api('corrections/' + target + '/' + route, { token, ...extra }, status);
  const request = () => action('more_info_required', { reason: 'Please correct the kitchen description.' });
  await blocked();
  await action('under_review');
  await blocked();
  await action('link', { owner: d.matches[0].id });
  await request();
  await blocked();
  await t.test('Expired, replaced and wrong-listing tokens fail with a clear message', async () => {
    const first = d.editToken;
    assert.match(first, /^[a-f0-9]{64}$/);
    const {
      rows: [stamp],
    } = await db.query(
      "SELECT token_hash,expires_at-created_at=interval '168 hours' AS correct FROM moveon.edit_tokens WHERE listing_id=$1",
      [id],
    );
    assert.ok(stamp.correct);
    assert.equal(
      Buffer.from(stamp.token_hash).toString('hex'),
      createHash('sha256').update(first).digest('hex'),
    );
    assert.ok(!JSON.stringify(await api(path)).includes(first));
    await db.query(
      "UPDATE moveon.edit_tokens SET created_at=now()-interval '8 days',expires_at=now()-interval '1 day'",
    );
    assert.match((await correction(first, 'open', {}, 410)).message, /expired/);
    await action('renew_link');
    const second = d.editToken;
    await action('renew_link');
    assert.match((await correction(second, 'open', {}, 410)).message, /replaced/);
    const otherPath = 'admin/requests/' + other;
    const started = await api(otherPath, { action: 'under_review', revision: 1 });
    await api(otherPath, {
      action: 'more_info_required',
      revision: started.listing.revision,
      reason: 'Check dimensions',
    });
    assert.match((await correction(d.editToken, 'open', {}, 410, other)).message, /another request/);
  });
  const token = d.editToken;
  const { owner, vehicle, rates, revision, photos, documents, reason } = await correction(token);
  const data = { owner, vehicle, rates, photos, documents, consents: submission().consents };
  const save = (value, status = 200) =>
    correction(token, 'submit', { revision, data: value, turnstile: 'test' }, status);
  await begin();
  await t.test('Existing answers, private photo previews and document names only', async () => {
    assert.match(reason, /kitchen/);
    assert.deepEqual(owner, submission().owner);
    assert.equal(photos.length, 3);
    assert.equal(documents[0].name, 'sample.jpg');
    assert.doesNotMatch(JSON.stringify(documents), /private_key|url|base64/i);
    await correction(token, 'photo', { photo: photos[0].uploadId });
    await correction(token, 'photo', { photo: documents[0].uploadId }, 404);
  });
  await t.test(
    'Owner cannot change workflow, customer prices, unrelated files or another owner profile',
    async () => {
      const otherDetail = await api('admin/requests/' + other);
      for (const change of [
        (x) => (x.vehicle.status = 'published'),
        (x) => (x.rates.commission = 20),
        (x) => x.vehicle.deposit_paise++,
        (x) => (x.vehicle.owner_id = otherDetail.owner.id),
        (x) => (x.vehicle.customer_paise = 1),
        (x) => (x.photos[0].uploadId = otherDetail.files.find((f) => f.kind === 'photo').id),
        (x) => (x.documents[0].uploadId = otherDetail.files.find((f) => f.kind === 'document').id),
      ]) {
        const altered = structuredClone(data);
        change(altered);
        await save(altered, 422);
      }
      assert.equal((await api(path)).listing.status, 'more_info_required');
    },
  );
  await t.test(
    'Replacement, change history, notification, used link and shared owner isolation',
    async () => {
      data.rates.daily = 150000;
      data.vehicle.description = 'Corrected kitchen description';
      data.owner.full_name = 'Corrected Owner';
      data.documents = [{ ...(await upload('documents')), document_type: 'insurance' }];
      await save(data);
      assert.match((await correction(token, 'open', {}, 410)).message, /used/);
      await save(data, 410);
      d = await api(path);
      assert.equal(d.listing.status, 'submitted');
      assert.equal(d.owner.full_name, data.owner.full_name);
      assert.equal((await api('admin/requests/' + other)).owner.full_name, 'Test Owner');
      assert.ok(d.history.some((h) => /vehicle.description.*documents/.test(h.note)));
      assert.equal(Number(d.rates.find((r) => r.period === 'daily').owner_paise), 150000);
      assert.equal((await api('admin/notifications')).filter((n) => n.listing_id === id).length, 2);
    },
  );
  await t.test(
    'Deletion requires rejection or archival and explicit confirmation, removes old versions and invalidates links',
    async () => {
      const proof = data.documents[0].uploadId;
      const link = (await api('admin/links/' + proof, {})).url.slice(5);
      await api(link);
      await action('under_review');
      await action('rejected', { reason: 'Test rejection' });
      await action('delete_documents', {}, 422);
      await action('delete_documents', { confirmed: true });
      for (const key of [proof, documents[0].uploadId])
        await assert.rejects(access(filePath(key + '.raw')), { code: 'ENOENT' });
      await api(link, undefined, 404);
      const audit = (await db.query("SELECT * FROM moveon.admin_audit WHERE action='delete_documents'")).rows;
      assert.equal(audit.length, 2);
      assert.ok(
        audit.every((r) => r.no_open_deal_confirmed && r.admin_id === 'local:review' && r.created_at),
      );
    },
  );
  await t.test('Deletion blocked in approved and published', async () => {
    await action('under_review');
    await action('approved');
    await blocked();
    await action('price', {
      reason: 'Initial check or revised rate',
      rates: [
        { period: 'daily', type: 'percent', commission: '10', override: '', quote: false },
        { period: 'event', quote: true },
      ],
    });
    await action('published', { photos: photos.map((f) => f.uploadId) });
    await blocked();
  });
  await t.test('Private owner rate changes preserve published prices and block reuse', async () => {
    await action('rate_link');
    const code = d.editToken;
    const view = await correction(code);
    assert.deepEqual(Object.keys(view).sort(), ['rates', 'ratesOnly', 'reference', 'revision']);
    const update = {
      revision: view.revision,
      turnstile: 'test',
      data: { rates: { ...view.rates, daily: 190000 } },
    };
    await correction(code, 'submit', { ...update, data: { ...update.data, commission: 10 } }, 422);
    await correction(code, 'submit', update);
    await correction(code, 'open', {}, 410);
    d = await api(path);
    const daily = d.rates.find((r) => r.period === 'daily');
    assert.equal(Number(daily.customer_paise), 165000);
    assert.equal(Number(daily.owner_paise), 190000);
    assert.equal(daily.needs_recheck, true);
    assert.equal(d.listing.status, 'published');
    const price = async () =>
      Number(
        (await api('vehicles')).find((v) => v.id === id).prices.find((p) => p.period === 'daily')
          .customerPaise,
      );
    assert.equal(await price(), 165000);
    assert.ok(d.history.some((h) => h.action === 'Updated daily owner rate' && h.note.includes('1900.00')));
    await action('price', {
      reason: 'Initial check or revised rate',
      rates: [
        { period: 'daily', type: 'percent', commission: '10', override: '', quote: false },
        { period: 'event', quote: true },
      ],
    });
    assert.equal(await price(), 209000);
  });
  await t.test(
    'All enquiry sources, duplicate prevention, inbox authorization and concurrency',
    async (t) => {
      const base = {
        consent: 'yes',
        name: 'Demo Customer',
        phone: '9000000000',
        message: 'Test',
        start: '2099-12-11',
      };
      const vehicleQuery = {
        data: { ...base, source: 'vehicle', period: 'daily', listing: id, end: '2099-12-14' },
        turnstile: 'test',
      };
      const key = crypto.randomUUID();
      const receipt = await api('enquiries', vehicleQuery, 200, key);
      assert.match(receipt.reference, /^MOV-ENQ-[A-F0-9]{32}$/);
      assert.deepEqual(await api('enquiries', vehicleQuery, 200, key), receipt);
      assert.deepEqual(await api('enquiries', vehicleQuery), receipt);
      await api('enquiries', {
        turnstile: 'test',
        data: {
          ...base,
          source: 'event',
          end: '2099-12-11',
          city: 'Chennai',
          eventType: 'Wedding',
          guests: 'Under 200 guests',
          fleet: '1 Food Truck',
        },
      });
      await api('enquiries', {
        turnstile: 'test',
        data: {
          name: 'Demo',
          phone: base.phone,
          consent: 'yes',
          source: 'contact',
          topic: 'Vehicle Rental Enquiry',
          city: 'Chennai',
          message: 'Need a vehicle',
        },
      });
      await api('enquiries', { ...vehicleQuery, data: { ...vehicleQuery.data, status: 'closed' } }, 422);
      await api('enquiries', { ...vehicleQuery, data: { ...vehicleQuery.data, end: '2099-12-10' } }, 422);
      await api(
        'enquiries',
        { ...vehicleQuery, data: { ...vehicleQuery.data, message: 'Different' } },
        409,
        key,
      );
      const items = await api('admin/enquiries');
      assert.equal(items.length, 3);
      const route = 'admin/enquiries/' + items.find((e) => e.source === 'vehicle').id;
      for (const p of ['admin/enquiries', route])
        assert.equal((await fetch(app.origin + '/api/' + p)).status, 401);
      const item = await api(route);
      assert.equal(item.details.listing, id);
      const followUp = { status: 'contacted', note: 'Called', revision: item.revision };
      assert.equal(
        (
          await fetch(app.origin + '/api/' + route, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(followUp),
          })
        ).status,
        401,
      );
      assert.equal((await api(route, followUp)).history[0].note, 'Called');
      await api(route, followUp, 409);
      const catalogue = JSON.stringify(await api('vehicles'));
      for (const secret of [
        'Demo Customer',
        receipt.reference,
        '9000000000',
        'Called',
        'owner_paise',
        'commission',
        'PRIVATE_RC',
      ])
        assert.ok(!catalogue.includes(secret));
      await exercise(t, api, id, item.id, bytes, app.origin);
      d = await api(path);
      await action('inactive');
      await api('enquiries', { ...vehicleQuery, data: { ...vehicleQuery.data, message: 'Changed' } }, 409);
      await blocked();
    },
  );
  await t.test('Archive allows document removal', async () => {
    await action('archived');
    await action('delete_documents', { confirmed: true });
  });
  await t.test(
    'Cleanup purges only abandoned sessions older than 48 hours, including raw and verified files',
    async () => {
      await begin();
      const raw = await upload('documents', false),
        done = await upload('photos');
      await db.query(
        "UPDATE moveon.upload_sessions SET created_at=now()-interval '49 hours',expires_at=now()-interval '48 hours'",
      );
      await begin();
      const fresh = await upload('documents');
      const kept = (await db.query('SELECT private_key FROM moveon.files WHERE deleted_at IS NULL')).rows;
      assert.ok(kept.length >= 7);
      assert.equal((await cleanupAbandoned(db, storage)).slots, 2);
      for (const key of [raw.uploadId + '.raw', done.uploadId + '.jpg'])
        await assert.rejects(access(filePath(key)), { code: 'ENOENT' });
      for (const f of kept) await access(filePath(f.private_key));
      assert.deepEqual(await readFile(filePath(fresh.uploadId + '.raw')), bytes);
      assert.equal((await cleanupAbandoned(db, storage)).slots, 0);
    },
  );
  await t.test('Archiving also allows confirmed removal of an actual document', async () => {
    const route = 'admin/requests/' + other;
    let detail = await api(route);
    const proof = detail.files.find((f) => f.kind === 'document');
    for (const action of ['rejected', 'archived'])
      detail = await api(route, { action, revision: detail.listing.revision, reason: 'Declined' });
    await api(
      route,
      { action: 'delete_documents', revision: detail.listing.revision, confirmed: false },
      422,
    );
    await access(filePath(proof.id + '.raw'));
    await api(route, { action: 'delete_documents', revision: detail.listing.revision, confirmed: true });
    await assert.rejects(access(filePath(proof.id + '.raw')), { code: 'ENOENT' });
  });
});
