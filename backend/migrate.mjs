import { connectDatabase, migrate } from './database.mjs';
import { fileURLToPath } from 'node:url';

const local = process.argv.includes('--local');
const url = process.env.NEON_DEV_DATABASE_URL?.trim();
if (!local && !url) throw new Error('Set NEON_DEV_DATABASE_URL or use --local for PGlite.');
const db = local
  ? await connectDatabase(undefined, fileURLToPath(new URL('./.pglite', import.meta.url)))
  : await connectDatabase(url);
try {
  const applied = await migrate(db);
  console.log(local ? 'PGlite' : 'Neon', applied.length ? applied : 'No pending migrations');
} finally {
  await db.close();
}
