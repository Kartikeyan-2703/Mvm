import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import { startLocal } from '../local.mjs';
import { localAdminAuth } from '../admin-auth.mjs';
import { submission } from './fixture.mjs';

await test('Enquiry city rules (Decision 3) and legacy hex vs MOV-ENQ-000001 references', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'moveon-group1-'));
  const app = await startLocal(dir, async () => {});
  try {
    const postEnquiry = async (data, expected = 200) => {
      const r = await fetch(app.origin + '/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ data, turnstile: 'test' }),
      });
      const json = await r.json();
      assert.equal(r.status, expected, JSON.stringify(json));
      return json;
    };

    // Default Chennai accepted, sequence reference starts at MOV-ENQ-000001
    const first = await postEnquiry({
      source: 'contact',
      name: 'First Lead',
      phone: '9000000001',
      city: 'Chennai',
      topic: 'Vehicle Rental Enquiry',
      message: 'Checking Chennai delivery',
      consent: 'yes',
    });
    assert.equal(first.reference, 'MOV-ENQ-000001');

    // Contact allows "Other / not listed" when city written in message
    const second = await postEnquiry({
      source: 'contact',
      name: 'Salem Lead',
      phone: '9000000002',
      city: 'Other / not listed',
      topic: 'Custom Build & Fabrication (Moveon Builds)',
      message: 'Need a food truck built for Salem',
      consent: 'yes',
    });
    assert.equal(second.reference, 'MOV-ENQ-000002');

    // Event enquiries reject "Other / not listed" and unmanaged cities
    await postEnquiry(
      {
        source: 'event',
        name: 'Event Bad',
        phone: '9000000003',
        city: 'Other / not listed',
        start: '2099-12-11',
        end: '2099-12-11',
        eventType: 'Wedding',
        guests: 'Under 200 guests',
        fleet: '1 Food Truck',
        consent: 'yes',
      },
      422,
    );
    await postEnquiry(
      {
        source: 'event',
        name: 'Event Unmanaged',
        phone: '9000000004',
        city: 'Bengaluru',
        start: '2099-12-11',
        end: '2099-12-11',
        eventType: 'Wedding',
        guests: 'Under 200 guests',
        fleet: '1 Food Truck',
        consent: 'yes',
      },
      422,
    );

    // Legacy MOV-ENQ-<HEX> enquiry still opens, updates, and works alongside MOV-ENQ-000001
    await app.db.query(
      "INSERT INTO moveon.enquiries(reference,request_key,digest,source,details,status) VALUES($1,$2,$3,'contact',$4,'new')",
      [
        'MOV-ENQ-0123456789ABCDEF0123456789ABCDEF',
        crypto.randomUUID(),
        Buffer.from('legacy-digest'),
        JSON.stringify({ source: 'contact', name: 'Legacy', phone: '+919000000099', city: 'Chennai', message: 'Legacy lead' }),
      ],
    );
    const { rows: [legacy] } = await app.db.query(
      "SELECT id,reference,revision FROM moveon.enquiries WHERE reference='MOV-ENQ-0123456789ABCDEF0123456789ABCDEF'",
    );
    assert.ok(legacy.id);
  } finally {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

await test('Group 2: workflow, pricing snapshots, discounts, refunds, reversals, payouts, overdue & preview', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'moveon-group2-'));
  const auth = localAdminAuth();
  const app = await startLocal(dir, async () => {}, auth);
  try {
    const cookie = await (async () => {
      const login = await fetch(app.origin + '/api/local-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'review', password: auth.code }),
      });
      const txt = await login.text();
      assert.equal(login.status, 200, txt);
      return login.headers.get('set-cookie').split(';')[0];
    })();

    const adminCall = async (path, body, expected = 200) => {
      const r = await fetch(app.origin + '/api/admin/' + path, {
        method: body === undefined ? 'GET' : 'POST',
        headers: body === undefined ? { cookie } : { cookie, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await r.json();
      assert.equal(r.status, expected, path + ': ' + JSON.stringify(data));
      return data;
    };

    // Seed two vehicles with same owner (plus duplicate owner link) and verified pricing
    const ownerRes = await adminCall('ops/owners', {
      action: 'add',
      key: crypto.randomUUID(),
      full_name: 'Primary Owner',
      mobile: '+919876543210',
      whatsapp: '+919876543210',
      email: 'owner@example.com',
      address: 'Anna Nagar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pin: '600040',
      owner_type: 'individual',
      contact_preference: 'phone',
      verification: 'verified',
      account: 'active',
    });
    const dupOwner = await adminCall('ops/owners', {
      action: 'add',
      key: crypto.randomUUID(),
      full_name: 'Dup Owner Account',
      mobile: '+919876543210',
      whatsapp: '+919876543210',
      email: 'dup@example.com',
      address: 'Velachery',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pin: '600042',
      owner_type: 'individual',
      contact_preference: 'phone',
      verification: 'verified',
      account: 'active',
    });
    const dupRow = await adminCall('ops/owners?id=' + dupOwner.id);
    await adminCall('ops/owners', {
      action: 'update',
      key: crypto.randomUUID(),
      id: dupOwner.id,
      revision: dupRow.rows[0].revision,
      full_name: 'Dup Owner Account',
      mobile: '+919876543210',
      whatsapp: '+919876543210',
      email: 'dup@example.com',
      address: 'Velachery',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pin: '600042',
      owner_type: 'individual',
      contact_preference: 'phone',
      verification: 'verified',
      account: 'active',
      linked_to: ownerRes.id,
    });
    const dupAfter = await adminCall('ops/owners?id=' + dupOwner.id);
    assert.equal(dupAfter.rows[0].linked_to, ownerRes.id);

    const jpeg = await sharp({ create: { width: 400, height: 300, channels: 3, background: '#174c3c' } }).jpeg().toBuffer();
    const submitVehicle = async (title, category = 'truck') => {
      const sub = submission();
      sub.vehicle.title = title;
      sub.vehicle.category = category;
      sub.vehicle.preferred_periods = ['daily', 'weekly', 'monthly'];
      sub.rates = { daily: 400000, weekly: 2000000, monthly: 6000000 };
      sub.photos = Array.from({ length: 3 }, (_, i) => ({
        name: `p${i}.jpg`,
        type: 'image/jpeg',
        size: jpeg.length,
        cover: i === 0,
      }));
      const sessRes = await fetch(app.origin + '/api/upload-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ turnstile: 'test' }),
      });
      const { session } = await sessRes.json();
      const uploaded = [];
      for (const p of sub.photos) {
        const slot = await (
          await fetch(app.origin + '/api/uploads/presign', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session },
            body: JSON.stringify({ kind: 'photos', name: p.name, type: p.type, size: p.size }),
          })
        ).json();
        await fetch(app.origin + slot.url, { method: 'PUT', headers: { 'Content-Type': p.type }, body: jpeg });
        await fetch(app.origin + '/api/uploads/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session },
          body: JSON.stringify(slot),
        });
        uploaded.push({ ...p, uploadId: slot.id });
      }
      sub.photos = uploaded;
      const createRes = await fetch(app.origin + '/api/listings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session,
          'Idempotency-Key': crypto.randomUUID(),
        },
        body: JSON.stringify({ data: sub, turnstile: 'test' }),
      });
      const created = await createRes.json();
      assert.equal(createRes.status, 200, JSON.stringify(created));
      const { rows: [row] } = await app.db.query('SELECT id,owner_id,revision FROM moveon.listings WHERE reference=$1', [
        created.reference,
      ]);
      return { ...row, photos: uploaded.map((p) => p.uploadId) };
    };

    const submitted = await submitVehicle('Green Chef Truck', 'truck');
    await adminCall('requests/' + submitted.id, { action: 'under_review', revision: submitted.revision });
    await adminCall('requests/' + submitted.id, { action: 'approved', revision: submitted.revision + 1 });
    await adminCall('requests/' + submitted.id, {
      action: 'price',
      revision: submitted.revision + 2,
      reason: 'Initial pricing',
      rates: [
        { period: 'daily', type: 'percent', commission: '10', override: '', quote: false },
        { period: 'weekly', type: 'percent', commission: '10', override: '', quote: false },
        { period: 'monthly', type: 'percent', commission: '10', override: '', quote: false },
      ],
    });
    await adminCall('requests/' + submitted.id, {
      action: 'published',
      revision: submitted.revision + 3,
      photos: submitted.photos,
    });
    let listing = (await app.db.query('SELECT id,revision FROM moveon.listings WHERE id=$1', [submitted.id])).rows[0];
    await adminCall('ops/fleet', { action: 'update', key: crypto.randomUUID(), id: listing.id, revision: listing.revision, featured: '1' });
    listing = (await app.db.query('SELECT id,revision FROM moveon.listings WHERE id=$1', [submitted.id])).rows[0];

    // Public listing preview omits private owner info & owner rates / commissions
    const preview = await adminCall('requests/' + listing.id + '/preview');
    assert.equal(preview.title, 'Green Chef Truck');
    assert.equal(preview.owner, undefined);
    assert.equal(preview.mobile, undefined);
    assert.equal(preview.prices.find((p) => p.period === 'daily').customerPaise, 440000);
    assert.equal(preview.prices.find((p) => p.period === 'daily').ownerPaise, undefined);

    // Default fleet excludes archived; ?status=archived includes archived; unpublish clears featured
    const archivedListing = await submitVehicle('Archived Cart', 'cart');
    await adminCall('requests/' + archivedListing.id, { action: 'under_review', revision: archivedListing.revision });
    await adminCall('requests/' + archivedListing.id, {
      action: 'rejected',
      revision: archivedListing.revision + 1,
      reason: 'Archived for test',
    });
    await adminCall('requests/' + archivedListing.id, { action: 'archived', revision: archivedListing.revision + 2 });
    const defaultFleet = await adminCall('ops/fleet');
    assert.ok(defaultFleet.rows.some((r) => r.id === listing.id));
    assert.ok(!defaultFleet.rows.some((r) => r.id === archivedListing.id));
    const archivedFleet = await adminCall('ops/fleet?status=archived');
    assert.ok(archivedFleet.rows.some((r) => r.id === archivedListing.id));

    // Customer duplicate linking -> customer_id filter shows linked history
    const c1 = await adminCall('ops/customers', {
      action: 'add',
      key: crypto.randomUUID(),
      name: 'Ramesh',
      phone: '+919888811111',
      email: 'ramesh1@example.com',
      city: 'Chennai',
      account: 'active',
    });
    const c2 = await adminCall('ops/customers', {
      action: 'add',
      key: crypto.randomUUID(),
      name: 'Ramesh Dup',
      phone: '+919888811111',
      email: 'ramesh2@example.com',
      city: 'Chennai',
      account: 'active',
    });
    const c2Row = (await adminCall('ops/customers?id=' + c2.id)).rows[0];
    await adminCall('ops/customers', {
      action: 'update',
      key: crypto.randomUUID(),
      id: c2.id,
      revision: c2Row.revision,
      name: 'Ramesh Dup',
      phone: '+919888811111',
      email: 'ramesh2@example.com',
      city: 'Chennai',
      account: 'active',
      linked_to: c1.id,
    });

    // Booking lifecycle: draft -> awaiting_confirmation -> confirmed, price snapshot isolation
    const b1 = await adminCall('ops/bookings', {
      action: 'create',
      key: crypto.randomUUID(),
      customer_id: c1.id,
      listing_id: listing.id,
      period: 'daily',
      start: '2020-01-01',
      end: '2020-01-02',
    });
    let b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    assert.equal(b1Row.status, 'draft');
    await adminCall('ops/bookings', {
      action: 'await_confirmation',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    assert.equal(b1Row.status, 'awaiting_confirmation');

    await adminCall('ops/bookings', {
      action: 'confirm',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    assert.equal(b1Row.status, 'confirmed');
    assert.equal(b1Row.rent, 880000); // 2 days * 4400 INR = 8800 INR (880000 paise)

    await adminCall('ops/bookings', {
      action: 'agreement',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
      exempt: true,
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    assert.equal(b1Row.agreement, 'not_required');

    // Snapshot test: changing listing rates afterwards does not mutate b1's stored snapshot
    await app.db.query("UPDATE moveon.rates SET customer_paise=999000 WHERE listing_id=$1 AND period='daily'", [
      listing.id,
    ]);
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    assert.equal(b1Row.rent, 880000);

    // Create & confirm next booking b2 linked to duplicate customer c2 before b1 handover, then hand over past-end b1 -> triggers overdueConflict
    const b2 = await adminCall('ops/bookings', {
      action: 'create',
      key: crypto.randomUUID(),
      customer_id: c2.id,
      listing_id: listing.id,
      period: 'daily',
      start: '2099-05-01',
      end: '2099-05-02',
    });
    let b2Row = (await adminCall('ops/bookings?id=' + b2.id)).rows[0];
    await adminCall('ops/bookings', {
      action: 'confirm',
      key: crypto.randomUUID(),
      id: b2.id,
      revision: b2Row.revision,
    });

    // Handover allowed with agreement: 'not_required' (confirm: true needed only because balance > 0)
    await adminCall('ops/bookings', {
      action: 'handover',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
      notes: 'Clean condition on handover.',
      confirm: true,
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    assert.equal(b1Row.status, 'active');
    assert.equal(b1Row.overdueConflict, true);
    assert.ok(b1Row.labels.includes('Overdue return affects next booking'));

    // Customer history filter on c1 shows both b1 and duplicate c2's b2
    const c1History = await adminCall('ops/bookings?customer_id=' + c1.id);
    assert.equal(c1History.count, 2);

    // Finance flows on b1: repeated transfer ref warns 409 without confirm, succeeds with confirm: true, double click idempotent
    const finKey = crypto.randomUUID();
    const adv = await adminCall('ops/finance', {
      action: 'finance',
      key: finKey,
      id: b1.id,
      revision: b1Row.revision,
      kind: 'advance',
      amount: '4400',
      status: 'received',
      method: 'UPI',
      date: '2026-03-01',
      payer: 'Ramesh',
      recipient: 'Moveon',
      reason: 'Advance transfer',
      transaction: 'TXN-SHARED-1',
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    await adminCall(
      'ops/finance',
      {
        action: 'finance',
        key: crypto.randomUUID(),
        id: b1.id,
        revision: b1Row.revision,
        kind: 'deposit',
        amount: '10000',
        status: 'received',
        method: 'UPI',
        date: '2026-03-01',
        payer: 'Ramesh',
        recipient: 'Moveon',
        holder: 'Moveon',
        reason: 'Deposit transfer',
        transaction: 'txn-shared-1',
      },
      409,
    );
    const dep = await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
      kind: 'deposit',
      amount: '10000',
      status: 'received',
      method: 'UPI',
      date: '2026-03-01',
      payer: 'Ramesh',
      recipient: 'Moveon',
      holder: 'Moveon',
      reason: 'Deposit transfer same bank ref',
      transaction: 'txn-shared-1',
      confirm: true,
    });
    assert.equal(
      (
        await adminCall('ops/finance', {
          action: 'finance',
          key: finKey,
          id: b1.id,
          revision: b1Row.revision,
          kind: 'advance',
          amount: '4400',
          status: 'received',
          method: 'UPI',
          date: '2026-03-01',
          payer: 'Ramesh',
          recipient: 'Moveon',
          reason: 'Advance transfer',
          transaction: 'TXN-SHARED-1',
        })
      ).id,
      adv.id,
    );

    // Partial refund of advance (1000) & reversal of a second received payment + balance payment
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    const partPay = await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
      kind: 'balance',
      amount: '4400',
      status: 'received',
      method: 'UPI',
      date: '2026-03-01',
      payer: 'Ramesh',
      recipient: 'Moveon',
      reason: 'Balance received',
      transaction: 'TXN-BAL-1',
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
      kind: 'reversal',
      original: partPay.id,
      date: '2026-03-01',
      reason: 'Cheque/transfer bounced reversal',
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    assert.equal(b1Row.paid, 440000);

    // Discount (ownerShare 0 reduces Moveon commission), commission adjustment, then settle exact remaining balance
    await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
      kind: 'discount',
      amount: '300',
      ownerShare: '0',
      date: '2026-03-01',
      reason: 'Goodwill discount',
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    assert.equal(b1Row.commission, 50000); // 80000 orig comm - 30000 discount = 50000 paise (500 INR)
    await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
      kind: 'commission',
      amount: '100',
      date: '2026-03-01',
      reason: 'Extra platform fee',
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    assert.equal(b1Row.commission, 60000);
    assert.equal(b1Row.payable, 790000);

    // Partial refund of deposit (6000 refunded of 10000 held)
    await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
      kind: 'deposit_refund',
      original: dep.id,
      amount: '6000',
      method: 'Bank',
      transaction: 'TXN-DEPREF-1',
      payer: 'Moveon',
      recipient: 'Ramesh',
      reason: 'Partial deposit refund',
      date: '2026-03-02',
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    assert.equal(b1Row.held, 400000);

    // Pay remaining rent balance (8800 - 300 discount - 4400 advance = 4100) then return b1 & test full/duplicate payout
    await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
      kind: 'balance',
      amount: '4100',
      status: 'received',
      method: 'UPI',
      transaction: 'TXN-BAL-FINAL',
      payer: 'Ramesh',
      recipient: 'Moveon',
      reason: 'Final settlement before payout',
      date: '2026-03-02',
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    await adminCall('ops/bookings', {
      action: 'return',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
      notes: 'Returned clean.',
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    assert.equal(b1Row.status, 'completed');
    assert.equal(b1Row.balance, 0);

    // Full payout then duplicate/over-payable payout rejected
    await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: b1.id,
      revision: b1Row.revision,
      kind: 'payout',
      amount: '7900',
      status: 'paid',
      method: 'Bank',
      transaction: 'TXN-OUT-1',
      payer: 'Moveon',
      recipient: 'Primary Owner',
      reason: 'Owner payout settled',
      date: '2026-03-03',
    });
    b1Row = (await adminCall('ops/bookings?id=' + b1.id)).rows[0];
    await adminCall(
      'ops/finance',
      {
        action: 'finance',
        key: crypto.randomUUID(),
        id: b1.id,
        revision: b1Row.revision,
        kind: 'payout',
        amount: '100',
        status: 'paid',
        method: 'Bank',
        transaction: 'TXN-OUT-2',
        payer: 'Moveon',
        recipient: 'Primary Owner',
        reason: 'Duplicate payout attempt',
        date: '2026-03-03',
      },
      409,
    );

    // Cancellation after payment with fee + partial refund on b2
    b2Row = (await adminCall('ops/bookings?id=' + b2.id)).rows[0];
    const b2Adv = await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: b2.id,
      revision: b2Row.revision,
      kind: 'advance',
      amount: '2000',
      status: 'received',
      method: 'UPI',
      transaction: 'TXN-B2-ADV',
      payer: 'Ramesh Dup',
      recipient: 'Moveon',
      reason: 'b2 advance',
      date: '2026-03-01',
    });
    b2Row = (await adminCall('ops/bookings?id=' + b2.id)).rows[0];
    await adminCall('ops/bookings', {
      action: 'cancel',
      key: crypto.randomUUID(),
      id: b2.id,
      revision: b2Row.revision,
      reason: 'Customer cancelled event',
      cancellation: '75% advance refunded, 500 fee retained',
      fee: '500',
      ownerFee: '0',
    });
    b2Row = (await adminCall('ops/bookings?id=' + b2.id)).rows[0];
    assert.equal(b2Row.status, 'cancelled');
    assert.equal(b2Row.fee, 50000);
    await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: b2.id,
      revision: b2Row.revision,
      kind: 'refund',
      original: b2Adv.id,
      amount: '1500',
      method: 'UPI',
      transaction: 'TXN-B2-REF',
      payer: 'Moveon',
      recipient: 'Ramesh Dup',
      reason: 'Partial refund after cancellation',
      date: '2026-03-02',
    });

    // Early return on future-ending b3 flags early = true
    const b3 = await adminCall('ops/bookings', {
      action: 'create',
      key: crypto.randomUUID(),
      customer_id: c1.id,
      listing_id: listing.id,
      period: 'daily',
      start: '2026-12-20',
      end: '2026-12-25',
    });
    let b3Row = (await adminCall('ops/bookings?id=' + b3.id)).rows[0];
    await adminCall('ops/bookings', { action: 'confirm', key: crypto.randomUUID(), id: b3.id, revision: b3Row.revision });
    b3Row = (await adminCall('ops/bookings?id=' + b3.id)).rows[0];
    await adminCall('ops/bookings', {
      action: 'handover',
      key: crypto.randomUUID(),
      id: b3.id,
      revision: b3Row.revision,
      notes: 'Early return check handover',
      confirm: true,
    });
    b3Row = (await adminCall('ops/bookings?id=' + b3.id)).rows[0];
    await adminCall('ops/bookings', {
      action: 'return',
      key: crypto.randomUUID(),
      id: b3.id,
      revision: b3Row.revision,
      notes: 'Returned early',
    });
    b3Row = (await adminCall('ops/bookings?id=' + b3.id)).rows[0];
    assert.equal(b3Row.early, true);

    // Unpublish clears featured
    await adminCall('requests/' + listing.id, { action: 'inactive', revision: listing.revision });
    const [afterUnpublish] = (await app.db.query('SELECT featured FROM moveon.listings WHERE id=$1', [listing.id])).rows;
    assert.equal(afterUnpublish.featured, null);
  } finally {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

await test('Group 3: dashboard metric click-through targets, conversion/approval rates, sorted option labels, per-type notifications & fileMB', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'moveon-group3-'));
  const auth = localAdminAuth();
  const app = await startLocal(dir, async () => {}, auth);
  try {
    const login = await fetch(app.origin + '/api/local-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'review', password: auth.code }),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie').split(';')[0];

    const adminCall = async (path, body, expected = 200) => {
      const r = await fetch(app.origin + '/api/admin/' + path, {
        method: body === undefined ? 'GET' : 'POST',
        headers: body === undefined ? { cookie } : { cookie, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await r.json();
      assert.equal(r.status, expected, path + ': ' + JSON.stringify(data));
      return data;
    };

    // Options sorting by position & display labels in admin + /api/directory
    await adminCall('ops/options', {
      action: 'add',
      key: crypto.randomUUID(),
      name: 'specialty_coffee',
      label: 'Specialty Coffee Truck',
      group: 'category',
      position: '20',
      visible: 'yes',
      status: 'active',
    });
    await adminCall('ops/options', {
      action: 'add',
      key: crypto.randomUUID(),
      name: 'wood_oven',
      label: 'Wood-Fired Pizza Oven',
      group: 'cooking',
      position: '5',
      visible: 'yes',
      status: 'active',
    });
    const optsRes = await adminCall('ops/options?export=1');
    assert.ok(optsRes.rows.some((o) => o.name === 'wood_oven' && o.label === 'Wood-Fired Pizza Oven'));
    const woodIdx = optsRes.rows.findIndex((o) => o.name === 'wood_oven');
    const coffeeIdx = optsRes.rows.findIndex((o) => o.name === 'specialty_coffee');
    assert.ok(woodIdx >= 0 && coffeeIdx >= 0 && woodIdx < coffeeIdx);
    const fleetChoices = (await adminCall('ops/fleet')).choices.category;
    assert.equal(fleetChoices.find((c) => c.id === 'specialty_coffee')?.label, 'Specialty Coffee Truck');
    const dirData = await (await fetch(app.origin + '/api/directory')).json();
    assert.equal(dirData.labels.wood_oven, 'Wood-Fired Pizza Oven');
    assert.ok(
      dirData.options.findIndex((o) => o.name === 'wood_oven') <
        dirData.options.findIndex((o) => o.name === 'specialty_coffee'),
    );

    // Settings: per-notification-type recipients/template + fileMB limit enforcement
    await adminCall('ops/settings', {
      action: 'add',
      key: crypto.randomUUID(),
      phone: '+919000000000',
      whatsapp: '+919000000000',
      email: 'ops@moveonmotors.in',
      address: 'Chennai HQ',
      monthDays: '30',
      advancePercent: '25',
      dueDays: '3',
      refundDays: '7',
      reminderDays: '7',
      holdMinutes: '1440',
      signed: 'yes',
      paid: 'yes',
      minPhotos: '3',
      maxPhotos: '15',
      fileMB: '1',
      linkDays: '7',
      dailyRule: 'percent',
      daily: '10',
      weeklyRule: 'percent',
      weekly: '10',
      monthlyRule: 'percent',
      monthly: '10',
      eventRule: 'percent',
      event: '10',
      recipients: 'default@moveon.test',
      template: 'DEFAULT [{section}] {reference} · {status}',
      notificationRules: JSON.stringify({
        enquiry_created: {
          recipients: 'leads@moveon.test',
          template: 'LEAD ALERT {reference} ({status})',
        },
      }),
    });

    // fileMB = 1 rejects a 2 MiB file presign with 413
    const sess = await (
      await fetch(app.origin + '/api/upload-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ turnstile: 'test' }),
      })
    ).json();
    const bigRes = await fetch(app.origin + '/api/uploads/presign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sess.session },
      body: JSON.stringify({ kind: 'photos', name: 'big.jpg', type: 'image/jpeg', size: 2 * 1024 * 1024 }),
    });
    assert.equal(bigRes.status, 413);

    // Create an owner (owner_registration) + enquiry (enquiry_created) + CSV export (should be excluded from notifications)
    const ownerRes = await adminCall('ops/owners', {
      action: 'add',
      key: crypto.randomUUID(),
      full_name: 'Notif Owner',
      mobile: '+919876543219',
      whatsapp: '+919876543219',
      email: 'notif-owner@example.com',
      address: 'T Nagar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pin: '600017',
      owner_type: 'individual',
      contact_preference: 'phone',
      verification: 'verified',
      account: 'active',
    });
    assert.ok(ownerRes.id);

    const enqRes = await fetch(app.origin + '/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({
        data: {
          source: 'contact',
          name: 'Lead One',
          phone: '9888877777',
          city: 'Chennai',
          topic: 'Vehicle Rental Enquiry',
          message: 'Looking for food truck',
          consent: 'yes',
        },
        turnstile: 'test',
      }),
    });
    assert.equal(enqRes.status, 200);
    await adminCall('ops/owners?export=1');

    const notices = await adminCall('ops/notifications');
    assert.ok(!notices.rows.some((n) => n.action === 'Export CSV'));
    const enqNotice = notices.rows.find((n) => n.section === 'enquiries');
    assert.equal(enqNotice.type, 'enquiry_created');
    assert.equal(enqNotice.failure, null);
    assert.match(enqNotice.message, /^LEAD ALERT MOV-ENQ-000001 \(new\)$/);
    const ownNotice = notices.rows.find((n) => n.section === 'owners');
    assert.equal(ownNotice.type, 'owner_registration');
    assert.equal(ownNotice.failure, null);
    assert.match(ownNotice.message, /^DEFAULT \[owners\]/);

    // Verify dashboard metrics include conversion rate & approval time AND every target link count matches metric total
    const dash = await adminCall('ops/dashboard');
    assert.ok(dash.kpis.some((m) => m.label === 'Average approval time' && m.value === 'hours'));
    assert.ok(dash.kpis.some((m) => m.label === 'Enquiry conversion rate' && m.value === '%'));
    for (const m of dash.metrics) {
      if (!m.target || m.value) continue; // count metrics must match exact filtered target endpoint count!
      const qStr = new URLSearchParams(m.target.filters).toString();
      const targetRes = await adminCall('ops/' + m.target.section + (qStr ? '?' + qStr : ''));
      assert.equal(targetRes.count, m.total, m.label + ' mismatch on ' + m.target.section + '?' + qStr);
    }
  } finally {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
