import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { connectDatabase, migrate } from '../database.mjs';
import { rental } from '../rentals.mjs';
import { context, runReminders } from '../operations.mjs';
import { submission } from './fixture.mjs';

// Separate command. Both clients need committed fixtures, so only use an empty disposable branch.
test('Two Neon admins confirm overlapping bookings on separate backends', async (t) => {
  const url = process.env.NEON_DEV_DATABASE_URL?.trim();
  assert.ok(url, 'Set NEON_DEV_DATABASE_URL to a fresh disposable Neon branch');
  const open = async () => {
    const db = await connectDatabase(url);
    t.after(() => db.close());
    await db.exec("SET statement_timeout='30s'");
    return async (sql, ...params) => (await db.query(sql, params)).rows;
  };
  const setup = await connectDatabase(url);
  t.after(() => setup.close());
  assert.equal(
    (await setup.query("SELECT to_regnamespace('moveon') AS schema")).rows[0].schema,
    null,
    'Refusing to seed an existing Moveon database',
  );
  await migrate(setup);
  await runReminders(setup);
  const q = async (sql, ...args) => (await setup.query(sql, args)).rows;
  const insert = async (table, data) => {
    const fields = Object.keys(data);
    const params = fields.map(
      (key, i) => '$' + (i + 1) + (key === 'preferred_periods' ? '::text[]::moveon.period[]' : ''),
    );
    return (
      await q(
        'INSERT INTO moveon.' +
          table +
          ' (' +
          fields.join(',') +
          ') VALUES (' +
          params.join(',') +
          ') RETURNING id',
        ...Object.values(data),
      )
    )[0].id;
  };
  await q('BEGIN');
  const fixture = submission();
  const owner_id = await insert('owners', fixture.owner);
  const listing_id = await insert('listings', {
    ...fixture.vehicle,
    owner_id,
    idempotency_key: crypto.randomUUID(),
  });
  await q(
    "INSERT INTO moveon.consents(listing_id,kind,policy_version) SELECT $1,kind,'test' FROM unnest(ARRAY['terms','privacy','accuracy_authority','contact']) kind",
    listing_id,
  );
  await q(
    "INSERT INTO moveon.rates(listing_id,period,owner_paise,quote_required) VALUES ($1,'daily',100000,false),($1,'event',NULL,true)",
    listing_id,
  );
  for (const status of ['under_review', 'approved', 'published']) {
    if (status === 'published')
      await q(
        "UPDATE moveon.rates SET commission_type='percent',commission_value=10,customer_paise=110000 WHERE listing_id=$1 AND period='daily'",
        listing_id,
      );
    await q("SELECT moveon.transition($1,$2,'fixture')", listing_id, status);
  }
  const clients = [];
  for (const [i, admin] of ['first', 'second'].entries()) {
    const row = await rental(
      q,
      {
        action: 'create',
        listing_id,
        name: admin,
        phone: '+91900000000' + i,
        period: 'daily',
        start: '2099-01-0' + (1 + i),
        end: '2099-01-0' + (2 + i),
      },
      admin,
      {},
      true,
    );
    const run = await open();
    clients.push({ run, admin, id: row.id, pid: (await run('SELECT pg_backend_pid() AS pid'))[0].pid });
  }
  assert.notEqual(clients[0].pid, clients[1].pid);
  await q('COMMIT');
  // Hold the listing until PostgreSQL reports BOTH transactions waiting on locks.
  await q('BEGIN');
  await q('SELECT id FROM moveon.listings WHERE id=$1 FOR UPDATE', listing_id);
  const race = Promise.allSettled(
    clients.map(async ({ run, id, admin }) => {
      await run('BEGIN');
      try {
        const body = { id, revision: 1, action: 'confirm' };
        await context(run, admin, body);
        await rental(run, body, admin, {}, true);
        await run('COMMIT');
      } catch (err) {
        await run('ROLLBACK');
        throw err;
      }
    }),
  );
  let waiting = false;
  try {
    for (let i = 0; i < 60 && !waiting; i++) {
      const [row] = await q(
        'SELECT bool_and(cardinality(pg_blocking_pids(pid))>0) AS both FROM unnest($1::int[]) pid',
        clients.map((c) => c.pid),
      );
      waiting = row.both;
      if (!waiting) await delay(100);
    }
  } finally {
    await q('ROLLBACK');
  }
  const outcomes = await race;
  assert.ok(waiting, 'Both sessions must contend before the barrier releases');
  const errors = outcomes.filter((r) => r.status === 'rejected');
  assert.equal(errors.length, 1);
  assert.equal(errors[0].reason.status, 409);
  assert.match(errors[0].reason.message, /Unavailable/);
  const rows = await q(
    "SELECT id,status FROM moveon.operations WHERE listing_id=$1 AND section='bookings'",
    listing_id,
  );
  assert.deepEqual(rows.map((r) => r.status).sort(), ['confirmed', 'draft']);
  const days = await q('SELECT operation FROM moveon.reserved_days WHERE listing_id=$1', listing_id);
  assert.equal(days.length, 2);
  assert.ok(days.every((d) => d.operation === rows.find((r) => r.status === 'confirmed').id));
});
