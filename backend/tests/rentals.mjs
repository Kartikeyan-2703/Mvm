import assert from 'node:assert/strict';
export async function exercise(t, api, id, enquiry, photo, origin) {
  const post = (section, body, status) =>
    api('admin/ops/' + section, { key: crypto.randomUUID(), ...body }, status);
  const get = async (path) => (await api('admin/ops/' + path)).rows;
  await t.test('Secondary permissions apply to direct calls and are revoked immediately', async () => {
    const staff = await post('staff', { name: 'clerk', calendar: true });
    const res = await fetch(origin + '/api/local-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'clerk', password: staff.code }),
    });
    const cookie = res.headers.get('set-cookie').split(';')[0];
    const read = async (path) => (await fetch(origin + '/api/admin/' + path, { headers: { cookie } })).status;
    for (const path of [
      'ops/finance',
      'ops/staff',
      'requests',
      'ops/bookings',
      'enquiries',
      'ops/calendar?export=1',
    ])
      assert.equal(await read(path), 403);
    assert.equal(await read('ops/calendar'), 200);
    await post('staff', { id: staff.id, revision: 1, active: false });
    assert.equal(await read('ops/calendar'), 401);
  });
  await t.test('Admin directory, settings, publication, filters and document permissions', async () => {
    const draft = await post('content', { name: 'FAQ', text: 'Test question|Test answer' });
    assert.equal((await api('directory')).content.FAQ, undefined);
    await post('content', { ...draft, revision: 1, action: 'publish', name: 'FAQ' });
    assert.equal((await api('directory')).content.FAQ.text, 'Test question|Test answer');
    await post('content', { name: 'FAQ', text: '<script>test</script>' }, 422);
    await post('locations', { name: 'Test City', state: 'Tamil Nadu', status: 'active', accepts: 'yes' });
    await post('options', {
      name: 'test_grill',
      group: 'cooking',
      visible: 'yes',
      status: 'active',
      position: '1',
    });
    await post('settings', {
      linkDays: '7',
      template: 'Internal alert',
      recipients: 'internal@example.test',
    });
    const directory = await api('directory');
    assert.equal(
      directory.options[0].name === 'test_grill' || directory.options[1].name === 'test_grill',
      true,
    );
    assert.equal(directory.cities[0].name, 'Test City');
    assert.ok(!JSON.stringify(directory).includes('internal@example.test'));
    const owner = (await get('owners'))[0];
    assert.ok(owner.reference.startsWith('MOV-OWN-'));
    assert.equal((await get('enquiries?city=Chennai&source=vehicle')).length, 1);
    assert.equal((await get('enquiries?city=Test+City')).length, 0);
    const fleet = await get('fleet?status=published');
    assert.equal(fleet[0].id, id);
    assert.equal(
      (await get('calendar?view=month')).some((r) => r.status === 'tentative'),
      true,
    );
    const hold = await post('calendar', {
      action: 'block',
      listing_id: id,
      start: '2099-12-01',
      end: '2099-12-02',
      kind: 'hold',
      expires: '2099-11-30T10:00',
      reason: 'Review',
    });
    await post(
      'calendar',
      {
        action: 'block',
        listing_id: id,
        start: '2099-12-02',
        end: '2099-12-03',
        kind: 'inspection',
        reason: 'Check',
      },
      409,
    );
    await post('calendar', { ...hold, action: 'release', reason: 'Done', revision: 1 });
    assert.ok((await get('notifications')).length);
    await get('enquiries?export=1');
    assert.equal((await get('activity?action=Export+CSV')).length, 1);
  });
  await t.test(
    'Concurrent confirmation, private evidence, ledger, handover, return, refund, payout and reports',
    async () => {
      const body = {
        action: 'create',
        listing_id: id,
        period: 'daily',
        start: '2099-12-11',
        end: '2099-12-14',
      };
      const a = await post('bookings', { ...body, enquiry_id: enquiry, revision: 2 });
      const b = await post('bookings', { ...body, name: 'Other', phone: '+919000000001' });
      const results = await Promise.all(
        [a, b].map(async (row) => {
          try {
            await post('bookings', { ...row, action: 'confirm', revision: 1 });
            return true;
          } catch (err) {
            assert.match(err.message, /Unavailable/);
            return false;
          }
        }),
      );
      assert.equal(results.filter(Boolean).length, 1);
      const winner = results[0] ? a : b;
      const loser = results[0] ? b : a;
      await post('bookings', {
        ...loser,
        action: 'cancel',
        reason: 'Conflict',
        cancellation: 'No fee',
        revision: 1,
      });
      await post(
        'calendar',
        { ...body, action: 'block', kind: 'maintenance', reason: 'Service', start: body.end },
        409,
      );
      const booking = async () => (await get('bookings?id=' + winner.id))[0];
      const proof = { file: photo.toString('base64'), mime: 'image/jpeg' };
      const command = async (action, extra = {}, status = 200) =>
        post('bookings', { ...winner, revision: (await booking()).revision, action, ...extra }, status);
      const payment = async (kind, amount, extra = {}, status = 200) =>
        post(
          'finance',
          {
            ...winner,
            revision: (await booking()).revision,
            kind,
            amount,
            status: 'received',
            reason: 'Manual',
            method: 'Cash',
            payer: 'Customer',
            recipient: 'Moveon',
            transaction: crypto.randomUUID(),
            date: '2025-01-01',
            ...extra,
          },
          status,
        );
      const initial = await booking();
      assert.equal(initial.rent, 836000);
      assert.equal(initial.commission, 76000);
      await payment('payout', '7600', { status: 'paid' }, 409);
      await command('agreement', proof);
      const [file] = (await booking()).files;
      const link = await post('proof', { id: file.id });
      assert.equal((await fetch(origin + link.url)).status, 401);
      assert.ok((await api(link.url.slice(5))).byteLength);
      await payment('discount', '100', { ownerShare: '50' });
      await payment('charge', '200', { beneficiary: 'owner', type: 'damage' });
      const key = crypto.randomUUID();
      const pay = await payment('balance', '8460', { key });
      assert.deepEqual(await payment('balance', '8460', { key }), pay);
      const dep = await payment('deposit', '500', { holder: 'Moveon', confirm: true });
      await command('handover', { notes: 'Ready', confirm: true, ...proof });
      await command('return', { notes: 'Checked', ...proof });
      await payment('deduction', '100', { beneficiary: 'moveon', type: 'damage' });
      await payment('deposit_refund', '500', { original: dep.id }, 422);
      await payment('deposit_refund', '400', { original: dep.id });
      assert.equal((await booking()).held, 0);
      assert.equal((await booking()).payable, 775000);
      await payment('payout', '7750', { status: 'paid', ...proof });
      await payment('payout', '7750', { status: 'paid' }, 409);
      const report = await api('admin/ops/dashboard?metric=Commission%20earned');
      assert.equal(report.metrics.find((m) => m.label === 'Commission earned').total, 71000);
      assert.equal(report.rows[0].commission, 71000);
      assert.equal((await booking()).balance, 0);
      const notices = await get('notifications');
      assert.ok(notices.every((n) => n.delivery.endsWith('Not sent')));
      assert.deepEqual(await get('notifications'), notices);
      await post('notifications', { id: notices[0].id });
      assert.equal((await get('notifications'))[0].read, true);
    },
  );
  await t.test(
    'Pending payment, settlement, cancellation terms, refund limits, frozen prices and safe deletion',
    async () => {
      const pending = await post('bookings', {
        action: 'create',
        listing_id: id,
        period: 'daily',
        start: '2099-12-19',
        end: '2099-12-19',
        phone: '+919000000001',
        name: 'Cancellation example',
      });
      const getBooking = async () => (await get('bookings?id=' + pending.id))[0];
      const update = async (section, action, values, status = 200) =>
        post(section, { ...pending, revision: (await getBooking()).revision, action, ...values }, status);
      await update('bookings', 'confirm', {});
      const transfer = {
        transaction: crypto.randomUUID(),
        reason: 'Test transfer',
        date: '2025-01-01',
        status: 'pending',
        method: 'Cash',
        payer: 'Customer',
        recipient: 'Moveon',
        amount: '2090',
      };
      const before = await getBooking();
      const listing = await api('admin/requests/' + id);
      await api('admin/requests/' + id, {
        revision: listing.listing.revision,
        action: 'price',
        reason: 'Updated rate',
        rates: [
          { period: 'daily', type: 'percent', commission: '20', override: '', quote: false },
          { period: 'event', quote: true },
        ],
      });
      assert.equal((await getBooking()).rent, before.rent);
      const payment = await update('finance', 'record', { ...transfer, kind: 'balance' });
      assert.equal((await getBooking()).balance, 209000);
      await update('finance', 'settle', {
        entry: payment.id,
        entryRevision: 1,
        reason: 'Collected',
        status: 'received',
        date: transfer.date,
      });
      assert.equal((await getBooking()).balance, 0);
      await api('admin/requests/' + id, { action: 'archived', revision: listing.listing.revision + 1 }, 409);
      await update('bookings', 'cancel', {
        fee: '90',
        reason: 'Change of plans',
        cancellation: 'Retain cancellation charge',
      });
      assert.equal((await getBooking()).balance, -200000);
      const refund = {
        ...transfer,
        transaction: crypto.randomUUID(),
        original: payment.id,
        kind: 'refund',
        amount: '2000',
      };
      await update('finance', 'record', refund);
      await update('finance', 'record', { ...refund, amount: '100', transaction: crypto.randomUUID() }, 422);
      assert.equal((await getBooking()).balance, 0);
    },
  );
}
