import {today} from '../../shared/enquiries.ts';
import {add} from '../rentals.mjs';
import assert from 'node:assert/strict';
export async function exercise(t, api, id, enquiry, photo, origin) {
  const post = (section, body, status) =>
    api('admin/ops/' + section, { key: crypto.randomUUID(), ...body }, status);
  const get = async (path) => (await api('admin/ops/' + path)).rows;
  await t.test('Secondary permissions apply to direct calls and are revoked immediately', async (t) => {
    const basic = await post('staff', { name: 'standard' });
    const defaultRow = (await get('staff?id=' + basic.id))[0];
    assert.deepEqual(defaultRow.permissions.sort(), [
      'approve',
      'bookings',
      'calendar',
      'customers',
      'enquiries',
      'owners',
      'vehicles',
    ]);
    await post('staff', { id: 'local:review', active: false, revision: 1 }, 403);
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
    let revision = 1;
    const grant = (...names) =>
      post('staff', {
        id: staff.id,
        revision: revision++,
        active: true,
        ...Object.fromEntries(names.map((n) => [n, true])),
      });
    const deniedWrite = async (path) =>
      assert.equal(
        (
          await fetch(origin + '/api/admin/' + path, {
            method: 'POST',
            headers: { cookie, 'Content-Type': 'application/json' },
            body: JSON.stringify({ key: crypto.randomUUID(), name: 'attempt', super: true }),
          })
        ).status,
        403,
        path,
      );
    await grant();
    for (const path of [
      'ops/activity',
      'ops/staff',
      'requests',
      'enquiries/count',
      'notifications',
      'submit-draft',
      'specifications/' + id,
    ]) {
      if (path !== 'submit-draft') assert.equal(await read(path), 403, path);
      await deniedWrite(path);
    }
    for (const permission of [
      'dashboard',
      'vehicles',
      'enquiries',
      'bookings',
      'owners',
      'customers',
      'finance',
      'calendar',
      'options',
      'locations',
      'content',
      'notifications',
      'settings',
      'documents',
      'export',
    ]) {
      await t.test('Server grant and revoke ' + permission, async () => {
        const base =
          permission === 'documents'
            ? ['vehicles', 'finance', 'owners']
            : permission === 'export'
              ? ['calendar']
              : [];
        const path =
          permission === 'vehicles'
            ? 'ops/fleet'
            : permission === 'documents'
              ? 'specifications/' + id
              : permission === 'export'
                ? 'ops/calendar?export=1'
                : 'ops/' + permission;
        await grant(...base);
        assert.equal(await read(path), 403);
        if (!base.length) await deniedWrite(path);
        await grant(...base, permission);
        assert.equal(await read(path), 200);
        if (permission === 'vehicles')
          assert.deepEqual(
            await (await fetch(origin + '/api/admin/notifications', { headers: { cookie } })).json(),
            [],
          );
        if (permission === 'bookings') {
          await deniedWrite('ops/finance');
          assert.equal(await read('ops/finance?report=1'), 403);
        }
        await grant(...base);
        assert.equal(await read(path), 403);
      });
    }
    for (const [permission, base, path, action] of [
      ['approve', ['vehicles', 'owners'], 'requests/' + id, 'approved'],
      ['approve', ['vehicles', 'owners'], 'requests/' + id, 'published'],
      ['finance', ['vehicles', 'owners', 'pricing'], 'requests/' + id, 'price'],
      ['pricing', ['vehicles', 'owners', 'finance'], 'requests/' + id, 'price'],
      ['deleteDocuments', ['owners', 'vehicles', 'documents'], 'requests/' + id, 'delete_documents'],
      ['recordFinance', ['finance'], 'ops/finance', 'record'],
      ['manageStaff', [], 'ops/staff', 'staff'],
    ]) {
      await t.test('Independent permission ' + permission + ' for ' + action, async () => {
        const invoke = async () =>
          (
            await fetch(origin + '/api/admin/' + path, {
              method: 'POST',
              headers: { cookie, 'Content-Type': 'application/json' },
              body: JSON.stringify({ id, key: crypto.randomUUID(), action, revision: -1, reason: 'Audit' }),
            })
          ).status;
        await grant(...base);
        assert.equal(await invoke(), 403);
        await grant(...base, permission);
        if (permission === 'manageStaff') {
          assert.equal(await read(path), 200);
          await deniedWrite('ops/staff');
        } else assert.ok([404, 409].includes(await invoke()), action);
        await grant(...base);
        assert.equal(await invoke(), 403);
      });
    }
    await grant('notifications', 'enquiries');
    const limitedNotices = await (
      await fetch(origin + '/api/admin/ops/notifications', { headers: { cookie } })
    ).json();
    assert.ok(limitedNotices.rows.length);
    assert.ok(limitedNotices.rows.every((n) => n.section === 'enquiries'));
    await grant(...defaultRow.permissions, 'pricing');
    const restrictedRates = await (await fetch(origin + '/api/admin/requests/' + id, { headers: { cookie } })).json();
    assert.deepEqual(restrictedRates.rates, []);
    assert.deepEqual(restrictedRates.defaults, {});
    assert.ok(!restrictedRates.history.some(h => /price|rate|commission/i.test(h.action)));
    await grant(...defaultRow.permissions);
    const limited = await (await fetch(origin + '/api/admin/requests/' + id, { headers: { cookie } })).json();
    assert.deepEqual(limited.rates, []);
    assert.ok(limited.files.every((f) => f.kind === 'photo'));
    await post('staff', { id: staff.id, revision, active: false });
    assert.equal(await read('ops/calendar'), 401);
  });
  await t.test('Profiles, restrictions, duplicates, filter and export evidence', async () => {
    const [fleet] = await get('fleet?id=' + id);
    const [owner] = await get('owners?id=' + fleet.owner_id);
    const restricted = { ...owner, verification: 'verified', account: 'restricted' };
    await post('owners', restricted, 422);
    await post('owners', { ...restricted, reason: 'Review' }, 409);
    await post('owners', { ...restricted, reason: 'Review', confirm: true });
    const [saved] = await get('owners?id=' + owner.id);
    assert.equal(saved.account, 'restricted');
    assert.equal(saved.verification, 'verified');
    assert.equal((await get('fleet?id=' + id))[0].status, 'published');
    await post('owners', { ...saved, account: 'active' });
    const [lead] = await get('enquiries?id=' + enquiry);
    const [customer] = await get('customers?id=' + lead.customer_id);
    assert.equal(customer.phone, '+919000000000');
    assert.ok(customer.possible_matches.length);
    assert.equal(customer.linked_to, null);
    assert.ok((await get('customers?search=9000000000')).some((c) => c.id === customer.id));
    await post('customers', { ...customer, account: 'restricted', reason: 'Review' });
    await post(
      'bookings',
      {
        action: 'create',
        listing_id: id,
        customer_id: customer.id,
        period: 'daily',
        start: '2099-01-01',
        end: '2099-01-02',
      },
      409,
    );
    await post('customers', {
      ...customer,
      account: 'active',
      revision: customer.revision + 1,
      linked_to: customer.possible_matches[0].id,
    });
    assert.equal((await get('customers?id=' + customer.id))[0].linked_to, customer.possible_matches[0].id);
    assert.equal((await get('enquiries?id=' + enquiry))[0].customer_id, customer.id);
    for (const section of ['customers', 'owners']) {
      assert.ok((await get(section + '?export=1&city=Chennai')).length);
      assert.deepEqual(await get(section + '?export=1&city=Absent'), []);
    }
  });
  await t.test('Admin directory, settings, publication, filters and document permissions', async () => {
    const contact = (await get('enquiries?source=contact'))[0];
    let version = contact.revision;
    for (const status of [
      'contacted',
      'awaiting_owner_response',
      'availability_confirmed',
      'new',
      'closed',
      'contacted',
      'cancelled',
      'new',
    ]) {
      const body = { id: contact.id, revision: version, status, assigned: 'local:review', note: 'Follow up' };
      if (['closed', 'cancelled'].includes(status) || ['closed', 'cancelled'].includes(contact.status))
        await post('enquiries', body, 422);
      await post('enquiries', { ...body, reason: 'Customer requested' });
      version++;
      contact.status = status;
      const saved = (await get('enquiries?id=' + contact.id))[0];
      assert.equal(saved.assigned, 'local:review');
      assert.equal(saved.status, status);
      assert.ok(saved.history.length);
      if (status === 'awaiting_owner_response')
        assert.equal((await get('dashboard?metric=Awaiting+owner+response'))[0].id, contact.id);
    }
    await post('enquiries', { id: contact.id, revision: version, status: 'converted' }, 409);
    const draftRecord = await post('drafts', { name: 'Incomplete vehicle' });
    await post('drafts', {
      ...draftRecord,
      revision: 1,
      action: 'answers',
      answers: { title: 'Test truck' },
    });
    const [savedDraft] = await get('drafts?id=' + draftRecord.id);
    assert.equal(savedDraft.answers.title, 'Test truck');
    await post('drafts', { ...savedDraft, action: 'archive' });
    assert.equal((await get('drafts?id=' + draftRecord.id))[0].status, 'archived');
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
    assert.deepEqual([directory.minPhotos, directory.maxPhotos, directory.fileMB], [3, 15, 10]);
    const [setting] = await get('settings');
    for (const invalid of [
      { holdMinutes: '0' },
      { fileMB: '0' },
      { minPhotos: '2' },
      { maxPhotos: '16' },
      { linkDays: '8' },
      { advancePercent: '101' },
    ])
      await post('settings', { ...setting, ...invalid }, 422);
    const history = await get('activity?record=' + setting.id);
    assert.ok(history.some((h) => h.admin === 'local:review' && h.after_value.data.linkDays === '7'));
    assert.ok(!JSON.stringify(await get('activity')).includes('credential'));
    assert.equal(
      directory.options[0].name === 'test_grill' || directory.options[1].name === 'test_grill',
      true,
    );
    assert.equal(directory.cities[0].name, 'Test City');
    assert.ok(!JSON.stringify(directory).includes('internal@example.test'));
    const [option] = await get('options?search=test_grill');
    await post('options', { ...option, status: 'inactive' });
    assert.ok(!(await api('directory')).options.some((o) => o.name === 'test_grill'));
    await post('options', { ...option, revision: 2, position: '0', visible: 'no' });
    assert.equal((await api('directory')).options[0].visible, 'no');
    const location = { name: 'Chennai', state: 'Tamil Nadu', status: 'inactive', accepts: 'no' };
    await post('locations', location, 409);
    const managed = await post('locations', { ...location, confirm: true });
    assert.equal((await get('fleet?id=' + id))[0].status, 'published');
    await post('locations', { ...location, ...managed, status: 'active', accepts: 'yes', revision: 1 });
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
    const temporary = await post('calendar', {
      action: 'block',
      kind: 'hold',
      listing_id: id,
      reason: 'Default hold',
      start: '2099-05-01',
      end: '2099-05-01',
    });
    const expiry = Date.parse((await get('calendar?id=' + temporary.id))[0].expires);
    assert.ok(Math.abs(expiry - Date.now() - 86400000) < 30000);
    await post('calendar', { ...temporary, action: 'release', revision: 1, reason: 'Tested' });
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
    assert.equal((await get('activity?action=Export+CSV')).length, 6);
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
      const a = await post('bookings', { action: 'create', enquiry_id: enquiry, revision: 2 });
      const linked = (await get('bookings?id=' + a.id))[0];
      assert.equal(linked.enquiry_id, enquiry);
      assert.equal(linked.customer, 'Demo Customer');
      await post('bookings', { ...body, enquiry_id: enquiry, revision: 3 }, 409);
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
      const metric = async (label, range = '') =>
        (await api('admin/ops/dashboard?' + range)).metrics.find((m) => m.label === label).total;
      assert.equal(await metric('Rental value'), 836000);
      assert.equal(await metric('Rental value', 'city=Absent'), 0);
      assert.equal(await metric('Rental value', 'city=Chennai'), 836000);
      assert.equal(await metric('Rental value', 'from=2099-12-12'), 0);
      assert.equal(await metric('Confirmed bookings'), 1);
      assert.equal(await metric('Commission earned'), 0);
      assert.equal(await metric('Upcoming handovers'), 0);
      assert.equal(await metric('Published vehicles'), 1);
      assert.equal(await metric('Total owners'), (await get('owners')).length);
      await command('handover', { notes: 'Requires confirmation' }, 409);
      const [cfg] = await get('settings');
      await post('settings', { ...cfg, signed: 'yes', paid: 'yes' });
      await command('handover', { notes: 'Policy blocks', confirm: true }, 409);
      await post('settings', { ...cfg, revision: cfg.revision + 1, signed: 'no', paid: 'no' });
      await command('return', { notes: 'Missing handover' }, 409);
      await command('edit', { start: body.start, end: body.end, terms: 'Changed' }, 422);
      await command('edit', { start: body.start, end: body.end, terms: 'Changed', reason: 'New terms' });
      assert.equal(initial.rent, 836000);
      assert.equal(initial.commission, 76000);
      await payment('payout', '7600', { status: 'paid' }, 409);
      await command('agreement', proof);
      const [file] = (await booking()).files;
      const link = await post('proof', { id: file.id });
      assert.equal((await fetch(origin + link.url)).status, 401);
      assert.ok((await api(link.url.slice(5))).byteLength);
      await payment('discount', '800', { ownerShare: '0' }, 409);
      await payment('discount', '100', { ownerShare: '101' }, 422);
      await payment('discount', '100', { ownerShare: '50' });
      const discounted = await booking();
      assert.deepEqual([discounted.commission, discounted.payable, discounted.due], [71000, 755000, 826000]);
      const advance = await payment('advance', '200');
      await payment('reversal', '0', { original: advance.id, reason: '' }, 422);
      await payment('balance', '1', { method: 'Transfer 123456789' }, 422);
      await payment('balance', '99999', {}, 409);
      await payment('reversal', '0', { original: advance.id });
      await payment('reversal', '0', { original: advance.id }, 409);
      await payment('refund', '10', { original: advance.id }, 409);
      assert.equal((await booking()).balance, 826000);
      await payment('charge', '200', { beneficiary: 'owner', type: 'damage' });
      const key = crypto.randomUUID();
      const pay = await payment('balance', '8460', { key, transaction: 'audit-ref' });
      await payment('deposit', '500', { holder: 'Moveon', transaction: 'AUDIT-REF' }, 409);
      assert.deepEqual(await payment('balance', '8460', { key }), pay);
      const dep = await payment('deposit', '500', { holder: 'Moveon', confirm: true, transaction: 'AUDIT-REF' });
      await command('handover', { notes: 'Ready', confirm: true, ...proof });
      await command('cancel', { reason: 'Active' }, 409);
      const block = await post('calendar', {
        ...body,
        action: 'block',
        start: '2099-12-16',
        end: '2099-12-16',
        reason: 'Busy',
        kind: 'maintenance',
      });
      await command('edit', { start: body.start, end: '2099-12-16', reason: 'Extend' }, 409);
      await post('calendar', { ...block, action: 'release', revision: 1, reason: 'Released' });
      assert.equal(await metric('Active rentals'),1);
      await command('return', { notes: 'Checked', refundDue:today(), ...proof });
      await command('cancel', { reason: 'Completed' }, 409);
      await command('dispute', { reason: 'Check damage' });
      await payment('payout', '1', { status: 'paid' }, 409);
      await command('dispute', { reason: 'Resolved' });
      await payment('deduction', '100', { beneficiary: 'moveon', type: 'damage' });
      await payment('deposit_refund', '500', { original: dep.id }, 422);
      await payment('deposit_refund', '150', { original: dep.id });
      assert.equal((await booking()).depositStatus, 'partially refunded');
      assert.equal((await booking()).held, 25000);
      assert.equal(await metric('Deposit refunds due'),25000);
      await payment('deposit_refund', '251', { original: dep.id }, 422);
      await payment('deposit_refund', '250', { original: dep.id });
      assert.equal((await booking()).held, 0);
      assert.equal((await booking()).payable, 775000);
      assert.equal((await booking()).early, true);
      const free = await post('calendar', {
        ...body,
        action: 'block',
        kind: 'inspection',
        reason: 'Returned early',
      });
      await post('calendar', { ...free, action: 'release', revision: 1, reason: 'Done' });
      const reminders = await get('notifications?action=Payout+pending');
      assert.equal(reminders.length, 1);
      assert.deepEqual(await get('notifications?action=Payout+pending'), reminders);
      const payout = await payment('payout', '7750', { status: 'processing', ...proof });
      await payment('payout', '1', { status: 'pending' }, 409);
      await payment('payout', '7750', { status: 'paid' }, 409);
      await payment('payout', '7750', {
        action: 'settle',
        entry: payout.id,
        entryRevision: 1,
        status: 'paid',
      });
      await payment(
        'payout',
        '7750',
        { action: 'settle', entry: payout.id, entryRevision: 1, status: 'paid' },
        409,
      );
      await payment('payout', '7750', { status: 'paid' }, 409);
      const report = await api('admin/ops/dashboard?metric=Commission%20earned');
      assert.equal(report.metrics.find((m) => m.label === 'Commission earned').total, 71000);
      assert.equal(report.rows[0].commission, 71000);
      assert.equal((await booking()).balance, 0);
      assert.equal(await metric('Payments collected', 'from=2025-01-02'), 0);
      assert.equal(await metric('Payments collected', 'from=2025-01-01&to=2025-01-01'), 846000);
      assert.equal(await metric('Commission earned', 'from=2099-12-11'), 0);
      assert.equal(await metric('Commission earned', 'to=2099-12-10'), 71000);
      assert.equal((await get('dashboard?metric=Total+customers'))[0].section, 'customers');
      for (const m of report.metrics) {
        const detail = await api('admin/ops/dashboard?metric=' + encodeURIComponent(m.label) + '&export=1');
        assert.equal(
          m.total,
          m.value ? detail.rows.reduce((n, row) => n + row[m.value], 0) : detail.rows.length,
          m.label,
        );
      }
      assert.equal(report.metrics.find((m) => m.label === 'Payments collected').total, 846000);
      assert.equal(report.metrics.find((m) => m.label === 'Other service revenue').total, 10000);
      const events = await get('notifications?export=1');
      for (const section of ['vehicles', 'enquiries', 'bookings', 'finance', 'owners'])
        assert.ok(
          events.some((e) => e.section === section),
          section,
        );
      assert.ok(events.every((e) => !('after_value' in e) && !('amount' in e) && !('url' in e)));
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
      const override = (price) => ({
        action: 'price',
        revision: listing.listing.revision,
        reason: 'Override',
        rates: [
          { period: 'daily', type: 'percent', commission: '20', override: price, quote: false },
          { period: 'event', quote: true },
        ],
      });
      await api('admin/requests/' + id, override('1800'), 422);
      const revised = await api('admin/requests/' + id, override('2250'));
      const rate = revised.rates.find((r) => r.period === 'daily');
      assert.equal(Number(rate.customer_paise) - Number(rate.owner_paise), 35000);
      listing.listing.revision++;
      await api('admin/requests/' + id, {
        revision: listing.listing.revision,
        action: 'price',
        reason: 'Updated rate',
        rates: [
          { period: 'daily', type: 'percent', commission: '20', override: '', quote: false },
          { period: 'event', quote: true },
        ],
      });
      const [defaults] = await get('settings');
      await post('settings', {
        ...defaults,
        dailyRule: 'percent',
        daily: '33',
        weeklyRule: 'fixed',
        weekly: '500',
        monthlyRule: 'percent',
        monthly: '5',
        eventRule: 'fixed',
        event: '150',
      });
      const pricingDefaults = (await api('admin/requests/' + id)).defaults;
      assert.deepEqual(
        [pricingDefaults.daily, pricingDefaults.weekly, pricingDefaults.monthly, pricingDefaults.event],
        ['33', '500', '5', '150'],
      );
      const after = await getBooking();
      for (const k of ['rent', 'commission', 'unitPrice', 'owner', 'rule']) assert.equal(after[k], before[k]);
      await update('finance', 'record', { ...transfer, kind: 'commission', amount: '5', reason: '' }, 422);
      await update('finance', 'record', { ...transfer, kind: 'commission', amount: '5' });
      assert.equal((await getBooking()).commission, 19500);
      await update('finance', 'record', { ...transfer, kind: 'owner_adjustment', amount: '5' });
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
      const cancelled=await get('dashboard?metric=Cancelled&from='+today()+'&to='+today());
      assert.ok(cancelled.some(r=>r.id===pending.id));
      assert.deepEqual(await get('dashboard?metric=Cancelled&from=2099-01-01'),[]);
      const released = await post('calendar', {
        action: 'block',
        kind: 'owner',
        listing_id: id,
        start: '2099-12-19',
        end: '2099-12-19',
        reason: 'Date available after cancellation',
      });
      await post('calendar', { ...released, action: 'release', revision: 1, reason: 'Checked' });
      const refund = {
        ...transfer,
        payer: 'Moveon',
        recipient: 'Customer',
        transaction: crypto.randomUUID(),
        original: payment.id,
        kind: 'refund',
        amount: '2000',
      };
      await update('finance', 'record', { ...refund, amount: '500' });
      assert.equal((await getBooking()).balance, -150000);
      await update('finance', 'record', { ...refund, transaction: crypto.randomUUID(), amount: '1500' });
      await update('finance', 'record', { ...refund, amount: '100', transaction: crypto.randomUUID() }, 422);
      assert.equal((await getBooking()).balance, 0);
    },
  );

  await t.test('Extension recalculates at the frozen rate and direct collection reduces payout', async () => {
    const row = await post('bookings', {
      action: 'create',
      listing_id: id,
      name: 'Extension',
      phone: '+919000000020',
      start: '2099-09-10',
      end: '2099-09-10',
      period: 'daily',
    });
    const current = async () => (await get('bookings?id=' + row.id))[0];
    const act = async (action, data = {}) =>
      post('bookings', { id: row.id, revision: (await current()).revision, action, ...data });
    await act('confirm');
    const rate = await current();
    await act('handover', { confirm: true, notes: 'Keys' });
    await act('edit', { start: rate.start, end: '2099-09-11', reason: 'Second day' });
    const extended = await current();
    assert.equal(extended.rent, 2 * rate.rent);
    assert.equal(extended.owner, 2 * rate.owner);
    const tx = {
      kind: 'advance',
      amount: '1000',
      reason: 'Direct payment',
      date: '2026-01-01',
      method: 'Cash',
      payer: 'Customer',
      recipient: 'Owner',
      transaction: crypto.randomUUID(),
      status: 'received',
    };
    await post('finance', { ...tx, id: row.id, revision: extended.revision });
    const direct = await current();
    assert.equal(direct.payable, extended.owner - 100000);
    assert.equal(direct.balance, extended.rent - 100000);
    assert.equal(direct.commission, extended.commission);
    await act('return', { notes: 'Early' });
    const payment = await post('finance', {
      ...tx,
      id: row.id,
      revision: (await current()).revision,
      kind: 'balance',
      recipient: 'Moveon',
      amount: String(direct.balance / 100),
      transaction: crypto.randomUUID(),
    });
    assert.ok(payment.id);
    await post('finance', {
      ...tx,
      id: row.id,
      revision: (await current()).revision,
      kind: 'payout',
      payer: 'Moveon',
      amount: String(direct.payable / 100),
      transaction: crypto.randomUUID(),
      status: 'paid',
    });
    assert.equal((await current()).payable, 0);
  });

  await t.test('Dashboard horizon, operational statuses, recent records and calendar expiry',async()=>{
    const metric=async label=>(await api('admin/ops/dashboard')).metrics.find(m=>m.label===label).total;
    const fleet=await get('fleet?export=1');
    assert.equal(await metric('Total vehicles'),fleet.filter(r=>r.status!=='archived').length);
    assert.equal(await metric('Pending approvals'),fleet.filter(r=>['submitted','under_review'].includes(r.status)).length);
    assert.equal(await metric('Needing correction'),fleet.filter(r=>r.status==='more_info_required').length);
    const leadRows=await get('enquiries?status=new');
    assert.equal(await metric('New enquiries'),leadRows.length);
    const recent=(await api('admin/ops/dashboard')).recent;
    assert.ok(recent.some(e=>e.source));
    assert.ok(recent.some(e=>e.section==='bookings'));
    const body={action:'create',listing_id:id,name:'Reminder',phone:'+919000000020',period:'daily'};
    for(const days of [7,8]){
      const start=add(today(),days);
      const row=await post('bookings',{...body,start,end:start});
      await post('bookings',{id:row.id,revision:1,action:'confirm'});
      assert.equal(await metric('Upcoming handovers'),days===7?1:0);
      await post('bookings',{id:row.id,revision:2,action:'cancel',reason:'Checked',cancellation:'No fee'});
    }
    const oldHold={action:'block',listing_id:id,kind:'hold',start:today(),end:today(),reason:'Past expiry',expires:'2020-01-01T12:00'};
    await post('calendar',oldHold,422);
    await post('calendar',{...oldHold,kind:'owner'},409);
    assert.ok((await api('vehicles')).find(v=>v.id===id).unavailable);

    // Decision 4: Secondary Admin without finance can create, edit dates, confirm at customer price, and cancel without money/fee
    const opsOnly = await post('staff', { name: 'opsonly', bookings: true, owners: true, vehicles: true, customers: true, enquiries: true });
    const opsLogin = await fetch(origin + '/api/local-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'opsonly', password: opsOnly.code }),
    });
    const opsCookie = opsLogin.headers.get('set-cookie').split(';')[0];
    const opsCall = async (p, body, status = 200) => {
      const r = await fetch(origin + '/api/admin/ops/' + p, {
        method: body ? 'POST' : 'GET',
        headers: { cookie: opsCookie, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify({ key: crypto.randomUUID(), ...body }) : undefined,
      });
      const json = await r.json();
      assert.equal(r.status, status, p + ' ' + JSON.stringify(json));
      return json;
    };
    const { rows: [leadWithOwner] } = await opsCall('enquiries?source=vehicle');
    assert.ok(leadWithOwner.owner_mobile);
    const secBkg = await opsCall('bookings', {
      action: 'create',
      listing_id: id,
      name: 'Sec Ops',
      phone: '+919000000044',
      period: 'daily',
      start: '2099-10-01',
      end: '2099-10-01',
    });
    await opsCall('bookings', { id: secBkg.id, revision: 1, action: 'confirm', advance: '500' }, 403);
    await opsCall('bookings', { id: secBkg.id, revision: 1, action: 'confirm' });
    const secDetail = (await opsCall('bookings?id=' + secBkg.id)).rows[0];
    assert.equal(secDetail.rent, 228000);
    assert.equal(secDetail.deposit > 0, true);
    for (const forbidden of ['owner', 'unitOwner', 'commission', 'rule', 'payable', 'payout'])
      assert.equal(forbidden in secDetail, false, 'Must not expose ' + forbidden);
    await opsCall('bookings', { id: secBkg.id, revision: 2, action: 'edit', start: '2099-10-01', end: '2099-10-02', reason: 'One more day' });
    assert.equal((await opsCall('bookings?id=' + secBkg.id)).rows[0].rent, 456000);
    await opsCall('bookings', { id: secBkg.id, revision: 3, action: 'cancel', reason: 'No fee test', cancellation: 'None', fee: '50' }, 403);
    await opsCall('bookings', { id: secBkg.id, revision: 3, action: 'cancel', reason: 'Free cancel', cancellation: 'None' });

    // Confirm Secondary Admin cannot cancel once any payment entry is recorded
    const paidSec = await post('bookings', {
      action: 'create',
      listing_id: id,
      name: 'Sec Paid',
      phone: '+919000000045',
      period: 'daily',
      start: '2099-10-05',
      end: '2099-10-05',
    });
    await post('bookings', { id: paidSec.id, revision: 1, action: 'confirm' });
    const adv = await post('finance', {
      id: paidSec.id,
      revision: 2,
      kind: 'advance',
      amount: '500',
      status: 'received',
      reason: 'Advance',
      method: 'Cash',
      payer: 'Customer',
      recipient: 'Moveon',
      transaction: crypto.randomUUID(),
      date: '2025-01-01',
    });
    await opsCall('bookings', { id: paidSec.id, revision: 3, action: 'cancel', reason: 'Blocked', cancellation: 'None' }, 403);
    await post('bookings', { id: paidSec.id, revision: 3, action: 'cancel', reason: 'Cleanup', cancellation: 'Full refund' });
    await post('finance', {
      id: paidSec.id,
      revision: 4,
      kind: 'refund',
      original: adv.id,
      amount: '500',
      reason: 'Refunded on cancel',
      method: 'Cash',
      payer: 'Moveon',
      recipient: 'Customer',
      transaction: crypto.randomUUID(),
      date: '2025-01-01',
    });

  });
}
