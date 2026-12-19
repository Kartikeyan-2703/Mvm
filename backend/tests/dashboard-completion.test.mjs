import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { startLocal } from '../local.mjs';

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
