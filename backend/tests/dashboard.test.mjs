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
  const payment = entry('balance', 1000000, {}, 'received'),
    payout = entry('payout', 800000, {}, 'paid');
  const check = (row, entries) =>
    safeRemoval(
      async (sql) => (sql.includes("section='bookings'") ? [row] : sql.startsWith('SELECT 1') ? [] : entries),
      'example',
      true,
    );
  await check(booking, [payment, payout]);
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
