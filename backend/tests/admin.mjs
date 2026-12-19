import assert from 'node:assert/strict';
export async function testAdmin(t, app, password, expire) {
  const login = async (name) => {
    const r = await fetch(app.origin + '/api/local-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, password }),
    });
    assert.equal(r.status, 200);
    return r.headers.get('set-cookie').split(';')[0];
  };
  const a = await login('one');
  const staff = await fetch(app.origin + '/api/admin/ops/staff', {
    method: 'POST',
    headers: { cookie: a, 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: crypto.randomUUID(), name: 'two', super: true }),
  });
  password = (await staff.json()).code;
  const b = await login('two');
  const request = async (path, body, status = 200, cookie = a) => {
    const r = await fetch(app.origin + (path.startsWith('/') ? path : '/api/admin/' + path), {
      headers: { cookie, 'Content-Type': 'application/json' },
      method: body ? 'POST' : 'GET',
      body: JSON.stringify(body),
    });
    const value = r.headers.get('Content-Type').includes('json') ? await r.json() : await r.arrayBuffer();
    assert.equal(r.status, status, path + ' ' + JSON.stringify(value).slice(0, 120));
    return value;
  };
  const [listing] = await request('requests');
  const path = 'requests/' + listing.id;
  let d = await request(path);
  const photos = d.files
    .filter((f) => f.kind === 'photo')
    .map((f) => f.id)
    .slice(0, 2);
  const doc = d.files.find((f) => f.kind === 'document');
  const link = (await request('links/' + doc.id, {})).url;
  const update = async (action, extra = {}, status = 200) => {
    const result = await request(path, { revision: d.listing.revision, action, ...extra }, status);
    if (status === 200) d = result;
  };
  await t.test('New request badges are independent for each admin', async () => {
    const [notice] = await request('notifications');
    assert.equal(notice.listing_id, listing.id);
    assert.equal(notice.read_at, null);
    await request('read/' + notice.id, {});
    assert.ok((await request('notifications'))[0].read_at);
    assert.equal((await request('notifications', undefined, 200, b))[0].read_at, null);
  });
  await t.test('Every admin route including document and photo access requires authentication', async () => {
    for (const [url, body] of [
      ['me'],
      ['logout', {}],
      ['requests'],
      [path],
      [path, {}],
      ['notifications'],
      ['read/1', {}],
      ['photos/' + photos[0]],
      ['links/' + doc.id, {}],
      [link],
    ])
      await request(url, body, 401, '');
    await request(link, undefined, 403, b);
    await request(link);
    expire();
    await request(link, undefined, 403);
    assert.equal((await request(path)).history.filter((e) => e.action === 'Viewed document').length, 1);
  });
  await t.test(
    'Concurrent admin edit conflicts, decisions require reasons and unpriced publish fails',
    async () => {
      const stale = await request(path, undefined, 200, b);
      await update('under_review');
      assert.match(
        (await request(path, { action: 'approved', revision: stale.listing.revision }, 409, b)).message,
        /already changed/,
      );
      await update('rejected', {}, 422);
      await update('more_info_required', {}, 422);
      await update('note', { note: 'Inspection recorded' });
      assert.equal(d.notes[0].note, 'Inspection recorded');
      await update(
        'edit',
        { title: 'Kitchen', summary: 'Summary', description: 'Contact owner@example.test' },
        422,
      );
      await update('edit', { title: 'Kitchen', summary: 'Summary', description: 'Private_RC' }, 422);
      await update('edit', { title: 'Kitchen', summary: 'Summary', description: 'Mobile food kitchen' });
      assert.equal(d.listing.title, 'Kitchen');
      await update('approved');
      await update('published', { photos }, 422);
      assert.deepEqual(await request('/api/vehicles'), []);
    },
  );
  await t.test('Publish only approved photos and customer prices, then revoke access', async () => {
    await update(
      'price',
      {
        reason: 'Incorrect quote test',
        rates: [
          { period: 'daily', quote: true },
          { period: 'event', quote: true },
        ],
      },
      422,
    );
    await update('price', {
      reason: 'Initial check or revised rate',
      rates: [
        { period: 'daily', type: 'fixed', commission: '100', override: '1400', quote: false },
        { period: 'event', quote: true },
      ],
    });
    assert.equal(Number(d.rates.find((r) => r.period === 'daily').customer_paise), 140000);
    await update('price', {
      reason: 'Initial check or revised rate',
      rates: [
        { period: 'daily', type: 'percent', commission: '10', override: '', quote: false },
        { period: 'event', quote: true },
      ],
    });
    await update('published', { photos });
    const [v] = await request('/api/vehicles');
    assert.equal(v.photos.length, 2);
    assert.equal(v.prices.find((p) => p.period === 'daily').customerPaise, 135802);
    assert.doesNotMatch(
      JSON.stringify(v),
      /owner|commission|email|phone|document|address|registration|PRIVATE_RC|123456|@example/i,
    );
    const photo = '/api/vehicles/photos/' + v.photos[0];
    await request(photo);
    await update('edit', { title: 'Kitchen', summary: 'Summary', description: 'Call 98765 43210' }, 422);
    await update('inactive');
    await request(photo, undefined, 404);
    assert.deepEqual(await request('/api/vehicles'), []);
    await update('published', { photos });
    await update('archived');
    assert.deepEqual(await request('/api/vehicles'), []);
  });
}
