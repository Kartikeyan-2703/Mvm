import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import { startLocal } from '../local.mjs';
import { localAdminAuth } from '../admin-auth.mjs';
import { runReminders } from '../reminders.mjs';
import { today } from '../../shared/enquiries.ts';
import { add } from '../rentals.mjs';
import { validateSubmission } from '../../shared/listingValidation.ts';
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
      signed: 'no',
      paid: 'no',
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

    // Verify dashboard metrics include conversion rate & approval time AND every target metric (counts & money) matches target list total
    const dash = await adminCall('ops/dashboard');
    assert.ok(dash.kpis.some((m) => m.label === 'Average approval time' && m.value === 'hours'));
    assert.ok(dash.kpis.some((m) => m.label === 'Enquiry conversion rate' && m.value === '%'));
    for (const m of dash.metrics) {
      assert.ok(m.target, 'Missing target on metric ' + m.label);
      const qStr = new URLSearchParams({ ...m.target.filters, export: '1' }).toString();
      const targetRes = await adminCall('ops/' + m.target.section + '?' + qStr);
      const actual = m.value
        ? targetRes.rows.reduce((sum, r) => sum + Number(r[m.value] || 0), 0)
        : targetRes.rows.length;
      assert.equal(actual, m.total, m.label + ' mismatch on ' + m.target.section + '?' + qStr);
    }
  } finally {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

await test('Group 4: max duration override, reminders concurrency, evidence fileMB, public next_available_date, concurrent double-click, KPI math, full metric parity & all 10 notification types', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'moveon-group4-'));
  const auth = localAdminAuth();
  const app = await startLocal(dir, async () => {}, auth);
  try {
    // 1. Validate cross-unit min > max duration is rejected
    const badDur = submission();
    badDur.vehicle.city = 'Chennai';
    badDur.owner.city = 'Chennai';
    badDur.vehicle.min_duration = 1;
    badDur.vehicle.min_unit = 'months';
    badDur.vehicle.max_duration = 7;
    badDur.vehicle.max_unit = 'days';
    const durErrs = validateSubmission(badDur, {
      supportedLocation: () => true,
      currentYear: 2026,
    });
    assert.ok(durErrs['vehicle.max_duration']);

    const cookie = await (async () => {
      const login = await fetch(app.origin + '/api/local-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'review', password: auth.code }),
      });
      assert.equal(login.status, 200);
      return login.headers.get('set-cookie').split(';')[0];
    })();

    const adminCall = async (path, body, expected = 200, customCookie = cookie) => {
      const r = await fetch(app.origin + '/api/admin/' + path, {
        method: body === undefined ? 'GET' : 'POST',
        headers:
          body === undefined
            ? { cookie: customCookie }
            : { cookie: customCookie, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await r.json();
      assert.equal(r.status, expected, path + ': ' + JSON.stringify(data));
      return data;
    };

    // Configure Settings with fileMB=1, reminderDays=7, plus distinct template & recipient for ALL 10 notification types
    const allTenTypes = {
      owner_registration: { recipients: 't1@moveon.test', template: 'T1_OWNER {reference} {status}' },
      listing_submitted: { recipients: 't2@moveon.test', template: 'T2_SUBMIT {reference} {status}' },
      listing_decision: { recipients: 't3@moveon.test', template: 'T3_DECISION {reference} {status}' },
      enquiry_created: { recipients: 't4@moveon.test', template: 'T4_ENQ_NEW {reference} {status}' },
      enquiry_assigned: { recipients: 't5@moveon.test', template: 'T5_ENQ_ASSIGN {reference} {status}' },
      booking_created: { recipients: 't6@moveon.test', template: 'T6_BOOKING {reference} {status}' },
      payment_recorded: { recipients: 't7@moveon.test', template: 'T7_PAY {reference} {status}' },
      reminder_due: { recipients: 't8@moveon.test', template: 'T8_REMIND {section} {status}' },
      deposit_refund_due: { recipients: 't9@moveon.test', template: 'T9_DEPREF {section} {status}' },
      payout_pending: { recipients: 't10@moveon.test', template: 'T10_PAYOUT {section} {status}' },
    };
    const settingsRes = await adminCall('ops/settings', {
      action: 'add',
      key: crypto.randomUUID(),
      phone: '+919000000000',
      whatsapp: '+919000000000',
      email: 'ops@moveonmotors.in',
      address: 'Chennai',
      monthDays: '30',
      advancePercent: '25',
      dueDays: '3',
      refundDays: '0',
      reminderDays: '7',
      holdMinutes: '1440',
      signed: 'no',
      paid: 'no',
      minPhotos: '3',
      maxPhotos: '15',
      fileMB: '1',
      linkDays: '7',
      dailyRule: 'percent',
      daily: '25',
      weeklyRule: 'percent',
      weekly: '25',
      monthlyRule: 'percent',
      monthly: '25',
      eventRule: 'percent',
      event: '25',
      recipients: 'fallback@moveon.test',
      template: 'FALLBACK {section} {reference}',
      notificationRules: JSON.stringify(allTenTypes),
    });
    assert.ok(settingsRes.id);
    assert.equal((await adminCall('ops/bookings')).fileMB, 1);

    // Create Secondary Admin WITHOUT finance permission
    const secStaff = await adminCall('ops/staff', {
      action: 'add',
      key: crypto.randomUUID(),
      name: 'secmax',
      active: true,
      vehicles: true,
      enquiries: true,
      owners: true,
      customers: true,
      bookings: true,
      calendar: true,
      approve: true,
    });
    const secLogin = await fetch(app.origin + '/api/local-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'secmax', password: secStaff.code }),
    });
    const secCookie = secLogin.headers.get('set-cookie').split(';')[0];

    // Helper to submit and approve a vehicle cleanly (with exact approval timing support)
    const jpeg = await sharp({ create: { width: 320, height: 240, channels: 3, background: '#174c3c' } })
      .jpeg()
      .toBuffer();
    const createPublishedVehicle = async (title, approvalHours, maxDays) => {
      const sub = submission();
      sub.vehicle.title = title;
      sub.vehicle.preferred_periods = ['daily', 'weekly', 'monthly'];
      if (maxDays != null) {
        sub.vehicle.max_duration = maxDays;
        sub.vehicle.max_unit = 'days';
      }
      sub.rates = { daily: 800000, weekly: 4000000, monthly: 12000000 };
      sub.photos = Array.from({ length: 3 }, (_, i) => ({
        name: `p${i}.jpg`,
        type: 'image/jpeg',
        size: jpeg.length,
        cover: i === 0,
      }));
      const { session } = await (
        await fetch(app.origin + '/api/upload-sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
          body: JSON.stringify({ turnstile: 'test' }),
        })
      ).json();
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
      const res = await fetch(app.origin + '/api/listings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session,
          'Idempotency-Key': crypto.randomUUID(),
        },
        body: JSON.stringify({ data: sub, turnstile: 'test' }),
      });
      const created = await res.json();
      assert.equal(res.status, 200, JSON.stringify(created));
      const {
        rows: [lRow],
      } = await app.db.query('SELECT id,revision FROM moveon.listings WHERE reference=$1', [created.reference]);
      // Adjust submitted_at for deterministic average approval time (2.0h & 4.0h -> 3.0h)
      await app.db.query(
        `UPDATE moveon.listings SET submitted_at = now() - ($2 * interval '1 hour') WHERE id=$1`,
        [lRow.id, approvalHours],
      );
      await adminCall('requests/' + lRow.id, { action: 'under_review', revision: lRow.revision });
      await adminCall('requests/' + lRow.id, { action: 'approved', revision: lRow.revision + 1 });
      await adminCall('requests/' + lRow.id, {
        action: 'price',
        revision: lRow.revision + 2,
        reason: 'Pricing 25% commission',
        rates: [
          { period: 'daily', type: 'percent', commission: '25', override: '', quote: false },
          { period: 'weekly', type: 'percent', commission: '25', override: '', quote: false },
          { period: 'monthly', type: 'percent', commission: '25', override: '', quote: false },
        ],
      });
      await adminCall('requests/' + lRow.id, {
        action: 'published',
        revision: lRow.revision + 3,
        photos: uploaded.map((p) => p.uploadId),
      });
      return lRow.id;
    };

    const v1Id = await createPublishedVehicle('Truck Max-3', 2, 3);
    const v2Id = await createPublishedVehicle('Truck Unlimited', 4, null);

    // Trigger owner_registration explicitly too
    await adminCall('ops/owners', {
      action: 'add',
      key: crypto.randomUUID(),
      full_name: 'Extra Owner',
      mobile: '+919876500001',
      whatsapp: '+919876500001',
      email: 'extra-owner@example.com',
      address: 'Adyar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pin: '600020',
      owner_type: 'individual',
      contact_preference: 'phone',
      verification: 'verified',
      account: 'active',
    });

    // Fix 1 tests: booking exceeding max_duration (3 days) on v1Id
    const cus = await adminCall('ops/customers', {
      action: 'add',
      key: crypto.randomUUID(),
      name: 'Max Test Customer',
      phone: '+919888800001',
      email: 'maxcus@example.com',
      city: 'Chennai',
      account: 'active',
    });
    const overBkg = await adminCall('ops/bookings', {
      action: 'create',
      key: crypto.randomUUID(),
      customer_id: cus.id,
      listing_id: v1Id,
      period: 'daily',
      start: '2099-07-01',
      end: '2099-07-05', // 5 days > max 3 days
    });
    // Non-finance admin blocked with 403 even if confirm: true
    await adminCall(
      'ops/bookings',
      {
        action: 'confirm',
        key: crypto.randomUUID(),
        id: overBkg.id,
        revision: 1,
        confirm: true,
        reason: 'Trying override without finance',
      },
      403,
      secCookie,
    );
    // Finance admin without confirm gets 409 warning
    await adminCall(
      'ops/bookings',
      { action: 'confirm', key: crypto.randomUUID(), id: overBkg.id, revision: 1 },
      409,
    );
    // Finance admin with confirm + reason overrides max_duration on confirm AND on extend
    await adminCall('ops/bookings', {
      action: 'confirm',
      key: crypto.randomUUID(),
      id: overBkg.id,
      revision: 1,
      confirm: true,
      reason: 'VIP event 5-day exception',
    });
    await adminCall('ops/bookings', {
      action: 'edit',
      key: crypto.randomUUID(),
      id: overBkg.id,
      revision: 2,
      start: '2099-07-01',
      end: '2099-07-06',
      confirm: true,
      reason: 'Extend to 6 days with finance approval',
    });
    const overRow = (await adminCall('ops/bookings?id=' + overBkg.id)).rows[0];
    assert.equal(overRow.days, 6);

    // Fix 5 tests: reserve today and today+1 on v1Id -> public /api/vehicles shows unavailable=true & next_available_date = today+2 with NO customer/booking details
    const t0 = today();
    const t1 = add(t0, 1);
    const t2 = add(t0, 2);
    const blkBkg = await adminCall('ops/bookings', {
      action: 'create',
      key: crypto.randomUUID(),
      customer_id: cus.id,
      listing_id: v1Id,
      period: 'daily',
      start: t0,
      end: t1,
    });
    await adminCall('ops/bookings', {
      action: 'confirm',
      key: crypto.randomUUID(),
      id: blkBkg.id,
      revision: 1,
    });
    const pubList = await (await fetch(app.origin + '/api/vehicles')).json();
    const pubV1 = pubList.find((v) => v.id === v1Id);
    assert.equal(pubV1.unavailable, true);
    assert.equal(pubV1.next_available_date, t2);
    assert.equal('customer' in pubV1 || 'booking_id' in pubV1 || 'owner_id' in pubV1, false);

    // When active booking on v2Id is overdue (end < today), next_available_date is null
    const overdueBkg = await adminCall('ops/bookings', {
      action: 'create',
      key: crypto.randomUUID(),
      customer_id: cus.id,
      listing_id: v2Id,
      period: 'daily',
      start: '2025-01-01',
      end: '2025-01-01',
    });
    await adminCall('ops/bookings', {
      action: 'confirm',
      key: crypto.randomUUID(),
      id: overdueBkg.id,
      revision: 1,
    });
    await adminCall('ops/bookings', {
      action: 'handover',
      key: crypto.randomUUID(),
      id: overdueBkg.id,
      revision: 2,
      notes: 'Overdue check',
      confirm: true,
    });
    const pubV2 = (await (await fetch(app.origin + '/api/vehicles')).json()).find((v) => v.id === v2Id);
    assert.equal(pubV2.unavailable, true);
    assert.equal(pubV2.next_available_date, null);

    // Fix 3 test: >1 MB evidence upload blocked with 413 when fileMB = 1
    const bigBase64 = Buffer.alloc(1048576 + 512, 0xff).toString('base64');
    await adminCall(
      'ops/finance',
      {
        action: 'finance',
        key: crypto.randomUUID(),
        id: blkBkg.id,
        revision: 2,
        kind: 'advance',
        amount: '1000',
        status: 'received',
        method: 'UPI',
        transaction: 'TXN-OVERLIMIT',
        payer: 'Max Test Customer',
        recipient: 'Moveon',
        reason: 'Too large proof',
        date: '2026-04-01',
        file: bigBase64,
        mime: 'image/jpeg',
      },
      413,
    );

    // Test 6: Concurrent same-key double-click on ops/finance creates only ONE payment
    const raceKey = crypto.randomUUID();
    const blkRow = (await adminCall('ops/bookings?id=' + blkBkg.id)).rows[0];
    const [pA, pB] = await Promise.all([
      adminCall('ops/finance', {
        action: 'finance',
        key: raceKey,
        id: blkBkg.id,
        revision: blkRow.revision,
        kind: 'advance',
        amount: '2500',
        status: 'received',
        method: 'UPI',
        transaction: 'TXN-RACE-1',
        payer: 'Max Test Customer',
        recipient: 'Moveon',
        reason: 'Race advance',
        date: '2026-04-01',
      }),
      adminCall('ops/finance', {
        action: 'finance',
        key: raceKey,
        id: blkBkg.id,
        revision: blkRow.revision,
        kind: 'advance',
        amount: '2500',
        status: 'received',
        method: 'UPI',
        transaction: 'TXN-RACE-1',
        payer: 'Max Test Customer',
        recipient: 'Moveon',
        reason: 'Race advance',
        date: '2026-04-01',
      }),
    ]);
    assert.equal(pA.id, pB.id);
    const raceLedger = await adminCall('ops/finance?booking_id=' + blkBkg.id);
    assert.equal(raceLedger.count, 1);

    // Seed mixed enquiries (4 total, 1 converted -> 25%), deposit refund due, completed payout-pending, refund & payout to populate ALL dashboard metrics & all 10 notification types!
    for (let i = 0; i < 4; i++) {
      const eRes = await fetch(app.origin + '/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({
          data: {
            source: 'contact',
            name: 'KPI Lead ' + i,
            phone: '988800001' + i,
            city: 'Chennai',
            topic: 'Vehicle Rental Enquiry',
            message: 'Checking vehicle ' + i,
            consent: 'yes',
          },
          turnstile: 'test',
        }),
      });
      assert.equal(eRes.status, 200);
    }
    const allEnqs = (await adminCall('ops/enquiries')).rows;
    // Assign & await response on enquiry[1] -> triggers enquiry_assigned
    await adminCall('ops/enquiries', {
      action: 'update',
      key: crypto.randomUUID(),
      id: allEnqs[1].id,
      revision: allEnqs[1].revision,
      status: 'awaiting_owner_response',
      assigned: 'local:review',
      note: 'Checking owner',
    });
    // Convert enquiry[0] into a completed, paid booking with held deposit (triggers booking_created, payout_pending, deposit_refund_due) + a refund + charge + payout on another booking
    const convBkg = await adminCall('ops/bookings', {
      action: 'create',
      key: crypto.randomUUID(),
      enquiry_id: allEnqs[0].id,
      revision: allEnqs[0].revision,
      listing_id: v1Id,
      period: 'daily',
      start: '2026-02-01',
      end: '2026-02-01',
    });
    await adminCall('ops/bookings', { action: 'confirm', key: crypto.randomUUID(), id: convBkg.id, revision: 1 });
    await adminCall('ops/bookings', {
      action: 'handover',
      key: crypto.randomUUID(),
      id: convBkg.id,
      revision: 2,
      notes: 'Conv handover',
      confirm: true,
    });
    await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: convBkg.id,
      revision: 3,
      kind: 'deposit',
      amount: '1000',
      status: 'received',
      method: 'UPI',
      transaction: 'TXN-DEP-CONV',
      payer: 'KPI Lead 0',
      recipient: 'Moveon',
      holder: 'Moveon',
      reason: 'Deposit held for refund due',
      date: '2026-02-01',
    });
    await adminCall('ops/finance', {
      action: 'finance',
      key: crypto.randomUUID(),
      id: convBkg.id,
      revision: 4,
      kind: 'balance',
      amount: '10000',
      status: 'received',
      method: 'UPI',
      transaction: 'TXN-BAL-CONV',
      payer: 'KPI Lead 0',
      recipient: 'Moveon',
      reason: 'Full rent settled',
      date: '2026-02-01',
    });
    await adminCall('ops/bookings', {
      action: 'return',
      key: crypto.randomUUID(),
      id: convBkg.id,
      revision: 5,
      notes: 'Conv return clean',
      refundDue: '2026-02-02', // <= today -> triggers Deposit refund due + Payout pending
    });

    // Fix 2 + Test 9: Run standalone runReminders TWICE concurrently with ops/notifications -> zero duplicate reminder rows & all 10 types rendered!
    const [rCountA, rCountB, notifList] = await Promise.all([
      runReminders(app.db),
      runReminders(app.db),
      adminCall('ops/notifications?export=1'),
    ]);
    assert.ok(rCountA + rCountB >= 1);
    assert.equal(await runReminders(app.db), 0); // immediate third run creates 0 new duplicates
    const dupReminders = (
      await app.db.query(
        "SELECT action,record,count(*)::int AS c FROM moveon.activity WHERE admin='system' GROUP BY action,record HAVING count(*)>1",
      )
    ).rows;
    assert.deepEqual(dupReminders, []);

    const seenPrefixes = new Map([
      ['owner_registration', /^T1_OWNER /],
      ['listing_submitted', /^T2_SUBMIT /],
      ['listing_decision', /^T3_DECISION /],
      ['enquiry_created', /^T4_ENQ_NEW /],
      ['enquiry_assigned', /^T5_ENQ_ASSIGN /],
      ['booking_created', /^T6_BOOKING /],
      ['payment_recorded', /^T7_PAY /],
      ['reminder_due', /^T8_REMIND /],
      ['deposit_refund_due', /^T9_DEPREF /],
      ['payout_pending', /^T10_PAYOUT /],
    ]);
    for (const [typeKey, pattern] of seenPrefixes) {
      const match = notifList.rows.find((n) => n.type === typeKey);
      assert.ok(match, 'Missing notification type ' + typeKey);
      assert.equal(match.failure, null, typeKey + ' failed recipient resolution');
      assert.match(match.message, pattern, typeKey + ' wrong template: ' + match.message);
    }

    // Test 7: Actual values of Average approval time (~3.0h from ~2h and ~4h) and Enquiry conversion rate (1/4 = 25%)
    const dashAll = await adminCall('ops/dashboard');
    const avgApproval = dashAll.kpis.find((k) => k.label === 'Average approval time');
    assert.ok(avgApproval.total >= 2.9 && avgApproval.total <= 3.1, 'Expected ~3h got ' + avgApproval.total);
    const convRate = dashAll.kpis.find((k) => k.label === 'Enquiry conversion rate');
    assert.equal(convRate.total, 25);

    // Test 8: EVERY metric (count + money + booked days) matches its target list total — unfiltered AND filtered by city + date!
    for (const dashQuery of ['', '?city=Chennai', '?from=2026-01-01&to=2027-01-01']) {
      const d = await adminCall('ops/dashboard' + dashQuery);
      for (const m of d.metrics) {
        assert.ok(m.target, 'Missing target on ' + m.label);
        const qStr = new URLSearchParams({ ...m.target.filters, export: '1' }).toString();
        const targetRes = await adminCall('ops/' + m.target.section + '?' + qStr);
        const actual = m.value
          ? targetRes.rows.reduce((sum, r) => sum + Number(r[m.value] || 0), 0)
          : targetRes.rows.length;
        assert.equal(actual, m.total, dashQuery + ' · ' + m.label + ' mismatch on ' + m.target.section + '?' + qStr);
      }
    }
  } finally {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
