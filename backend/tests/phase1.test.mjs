import { verify } from './verify.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connectDatabase, migrate } from '../database.mjs';

await test('Migrate commits once and skips unchanged SQL on rerun', async () => {
  const db = await connectDatabase();
  try {
    assert.deepEqual(await migrate(db), ['001_listings.sql','002_workflow.sql','003_uploads.sql','004_admin.sql','005_corrections.sql','006_enquiries.sql','007_operations.sql','008_enquiry_statuses.sql','009_dashboard_completion.sql']);
    const ledger = async () => (await db.query('SELECT * FROM public.moveon_migrations ORDER BY filename')).rows;
    const rows = await ledger();
    assert.equal(rows.length,9);
    assert.deepEqual(await migrate(db), []);
    assert.deepEqual(await ledger(),rows);
  } finally { await db.close(); }
});
await verify();
