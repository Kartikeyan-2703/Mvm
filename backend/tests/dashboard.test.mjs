import { connectDatabase, directConnection, migrate } from '../database.mjs';
import { operations } from '../operations.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { totals, safeRemoval, add } from '../rentals.mjs';
import { today } from '../../shared/enquiries.ts';
import { calculatePrice } from '../../shared/pricing.ts';
import { listingRules } from '../directory.mjs';

const booking = {
  status: 'completed',
  data: { rent: 1000000, owner: 800000, deposit: 500000, tax: 0, advance: 50000 },
};
const entry = (kind, amount, extra = {}, status = 'posted') => ({
  id: crypto.randomUUID(),
  status,
  data: { kind, amount, ...extra },
});
test('Section 12 example, direct owner collection, deposit and tax', () => {
  assert.equal(calculatePrice(800000, 'percent', '25').final, 1000000);
  const deposit = entry('deposit', 500000, {}, 'received');
  const t = totals(booking, [deposit]);
  assert.deepEqual(
    [t.rent, t.owner, t.commission, t.balance, t.held, t.serviceRevenue, t.collected],
    [1000000, 800000, 200000, 1000000, 500000, 0, 0],
  );
  const legacy = totals(booking, [entry('balance', 1000000, { recipient: 'Test Owner' }, 'received')]);
  assert.equal(legacy.collectorReview, true);
  assert.equal(legacy.eligible, false);
  const tx = [
    deposit,
    entry('advance', 300000, { recipient: 'Owner' }, 'received'),
    entry('balance', 700000, { recipient: 'Moveon' }, 'received'),
  ];
  const paid = totals(booking, tx);
  assert.deepEqual([paid.balance, paid.payable, paid.commission, paid.eligible], [0, 500000, 200000, true]);
  const adjusted = totals({ ...booking, data: { ...booking.data, tax: 2500 } }, [
    ...tx,
    entry('payout', 200000, {}, 'paid'),
    entry('charge', 10000, { payer: 'Customer', beneficiary: 'owner' }),
    entry('charge', 5000, { payer: 'Owner', beneficiary: 'third party' }),
    entry('refund', 50000, { payer: 'Owner' }, 'refunded'),
  ]);
  assert.deepEqual([adjusted.balance, adjusted.payable, adjusted.commission], [62500, 355000, 200000]);
});
test('Moveon, owner and shared discounts affect the intended parties', () => {
  for (const ownerShare of [0, 2500, 10000]) {
    const t = totals(booking, [entry('discount', 10000, { ownerShare })]);
    assert.deepEqual(
      [t.balance, t.commission, t.payable],
      [990000, 190000 + ownerShare, 800000 - ownerShare],
    );
  }
});
test('Derived labels use IST and leave lifecycle states unchanged', () => {
  const todayIST = today();
  const data = {
    ...booking.data,
    start: todayIST,
    end: todayIST,
    dueDate: add(todayIST, -1),
    dispute: 'Open',
  };
  const labels = (status) => totals({ status, data }, []).labels;
  assert.deepEqual(labels('confirmed'), [
    'Advance Pending',
    'Handover Pending',
    'Payment Overdue',
    'Disputed',
  ]);
  assert.ok(labels('active').includes('Return Due'));
  data.end = add(todayIST, -1);
  assert.ok(labels('active').includes('Overdue'));
  assert.ok(!labels('completed').includes('Overdue'));
});
test('Deletion guard isolates held deposits, unpaid payouts, disputes, balances and open rentals', async () => {
  const payment = entry('balance', 1000000, { recipient: 'Moveon' }, 'received'),
    payout = entry('payout', 800000, {}, 'paid');
  const check = (row, entries) =>
    safeRemoval(
      async (sql) => (sql.includes("section='bookings'") ? [row] : sql.startsWith('SELECT 1') ? [] : entries),
      'example',
      true,
    );
  await check(booking, [payment, payout]);
  await assert.rejects(
    check(booking, [entry('balance', 1000000, { recipient: 'Unknown' }, 'received'), payout]),
    { status: 409 },
  );
  for (const status of ['confirmed', 'active', 'pending'])
    await assert.rejects(check({ ...booking, status }, [payment, payout]), { status: 409 });
  await assert.rejects(
    check({ ...booking, data: { ...booking.data, dispute: 'Review' } }, [payment, payout]),
    { status: 409 },
  );
  for (const entries of [[payment], [payout], [payment, payout, entry('deposit', 1, {}, 'received')]])
    await assert.rejects(check(booking, entries), { status: 409 });
});
test('City activation and acceptance are separate, hidden options stay out of owner choices', () => {
  const city = { name: 'Sample', state: 'Tamil Nadu', active: true, accepts: 'no' };
  const rules = listingRules(
    {
      options: [
        { name: 'cart', group: 'category' },
        { name: 'hidden', visible: 'no' },
      ],
      cities: [city],
    },
    new Set(),
  );
  assert.deepEqual(rules.categories, ['cart']);
  assert.deepEqual(rules.equipment, []);
  assert.equal(rules.supportedLocation('Sample'), false);
  city.accepts = 'yes';
  assert.equal(rules.supportedLocation('Sample'), true);
  city.active = false;
  assert.equal(rules.supportedLocation('Sample'), false);
});

test('Direct database adapter commits, rolls back and releases the queue', async () => {
  const log = [];
  const conn = directConnection({ query: async (sql) => log.push(sql), end: async () => log.push('end') });
  const first = conn.transaction(async (tx) => {
    await tx.query('first');
    throw Error('stop');
  });
  const next = conn.transaction(async (tx) => {
    await tx.query('second');
    return 42;
  });
  await assert.rejects(first, /stop/);
  assert.equal(await next, 42);
  await conn.close();
  assert.deepEqual(log, ['BEGIN', 'first', 'ROLLBACK', 'BEGIN', 'second', 'COMMIT', 'end']);
});

test('Booking finance API safeguards', async (t) => {
  const db = await connectDatabase();
  t.after(() => db.close());
  await migrate(db);
  await db.query(
    "insert into moveon.staff(id,permissions) values ('writer','{bookings,finance,recordFinance}'),('viewer','{bookings,finance}')",
  );
  async function booking(status) {
    const data = JSON.stringify({
      rent: 1000000,
      owner: 800000,
      tax: 0,
      deposit: 500000,
      start: '2026-01-02',
      end: '2026-01-03',
    });
    return (
      await db.query(
        "INSERT INTO moveon.operations(section,reference,status,data) VALUES ('bookings',moveon.ref('BKG'),$1,$2) RETURNING *",
        [status, data],
      )
    ).rows[0];
  }
  async function run(row, admin, section, body) {
    return operations(
      db,
      null,
      { admin },
      section,
      { id: row.id, key: crypto.randomUUID(), revision: row.revision, reason: 'Audit', ...body },
      {},
      null,
    );
  }
  const pay = {
    kind: 'deposit',
    holder: 'Moveon',
    amount: '1000',
    method: 'Cash',
    transaction: 'test',
    date: '2025-01-01',
    payer: 'Customer',
    recipient: 'Moveon',
    status: 'received',
  };
  async function post(row, body) {
    const result = await run(row, 'writer', 'finance', { ...pay, ...body });
    row.revision++;
    return result;
  }
  async function current(row) {
    return totals(
      row,
      (await db.query('select * from moveon.operations where booking_id=$1', [row.id])).rows,
    );
  }
  await t.test('Unconfirmed bookings refuse money', async () => {
    for (const status of ['draft', 'awaiting_confirmation'])
      await assert.rejects(post(await booking(status), { transaction: status }), { status: 409 });
  });
  await t.test('Read-only finance cannot change fees, refund terms or cancel after payment', async () => {
    const row = await booking('confirmed');
    const cancel = { action: 'cancel', cancellation: 'Agreed terms' };
    for (const change of [{ fee: '500', ownerFee: '250' }, { refundDue: '2026-02-10' }])
      await assert.rejects(run(row, 'viewer', 'bookings', { ...cancel, ...change }), { status: 403 });
    await post(row, { transaction: 'deposit' });
    await assert.rejects(run(row, 'viewer', 'bookings', cancel), { status: 403 });
  });
  await t.test('Direct collection and remittance reconcile once without double counting', async () => {
    const row = await booking('completed');
    const payment = { kind: 'balance', recipient: 'Test Owner', amount: '10000', transaction: 'direct' };
    await assert.rejects(post(row, payment), { status: 422 });
    await post(row, { ...payment, collector: 'owner' });
    const before = await current(row);
    assert.deepEqual(
      [before.balance, before.payable, before.ownerReceivable, before.eligible],
      [0, 0, 200000, false],
    );
    const send = { kind: 'owner_remittance', payer: 'Owner', transaction: 'remit', amount: '2000' };
    await assert.rejects(post(row, { ...send, amount: '2001' }), { status: 409 });
    await post(row, send);
    const after = await current(row);
    assert.deepEqual(
      [after.collected, after.ownerReceivable, after.payable, after.commission],
      [1000000, 0, 0, 200000],
    );
    await assert.rejects(post(row, send), { status: 409 });
  });
  await t.test('Exact repeat cannot bypass the warning with confirmation and a new key', async () => {
    const row = await booking('confirmed');
    await post(row, { transaction: 'Transfer' });
    await assert.rejects(post(row, { transaction: ' transfer ', confirm: true }), { status: 409 });
    assert.equal((await current(row)).held, 100000);
  });
  await t.test('Reactivating a failed transaction cannot duplicate its successful replacement', async () => {
    const row = await booking('confirmed');
    const failed = await post(row, { transaction: 'retry', status: 'failed' });
    await post(row, { transaction: 'retry' });
    await assert.rejects(
      post(row, { action: 'settle', entry: failed.id, entryRevision: 1, confirm: true }),
      /already recorded/,
    );
    assert.equal((await current(row)).held, 100000);
  });
  await t.test('Cancelled booking permits only the paid and agreed settlement once', async () => {
    const row = await booking('confirmed');
    await run(row, 'writer', 'bookings', {
      action: 'cancel',
      fee: '500',
      ownerFee: '250',
      cancellation: 'Agreed terms',
    });
    row.revision++;
    const share = {
      kind: 'cancellation_settlement',
      amount: '250',
      transaction: 'settlement',
      payer: 'Moveon',
      recipient: 'Owner',
    };
    await assert.rejects(post(row, share), { status: 409 });
    await post(row, { kind: 'balance', amount: '500', transaction: 'fee' });
    await assert.rejects(post(row, { ...share, kind: 'payout', status: 'paid' }), { status: 409 });
    await post(row, share);
    await assert.rejects(post(row, { ...share, transaction: 'extra' }), { status: 409 });
  });
});
