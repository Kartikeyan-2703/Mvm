import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

export async function applyMigrations(db) {
  // The caller owns the transaction (commit for migrate, rollback for verification).
  await db.exec(`
    SELECT pg_advisory_xact_lock(426001, 1);
    CREATE TABLE IF NOT EXISTS public.moveon_migrations (
      filename text PRIMARY KEY, sha256 text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT clock_timestamp()
    );
  `);
  const directory = new URL('./migrations/', import.meta.url);
  const files = (await readdir(directory)).filter(name => /^\d+_.*\.sql$/.test(name)).sort();
  const { rows } = await db.query('SELECT filename, sha256 FROM public.moveon_migrations ORDER BY filename');
  const pending = [];
  for (const file of files) {
    const sql = (await readFile(new URL(file, directory), 'utf8')).replaceAll('\r\n','\n');
    const hash = createHash('sha256').update(sql).digest('hex');
    const applied = rows.find(row => row.filename === file);
    if (applied) {
      if (applied.sha256 !== hash) throw new Error('Applied migration changed: ' + file);
      continue;
    }
    await db.exec(sql);
    await db.query('INSERT INTO public.moveon_migrations(filename,sha256) VALUES ($1,$2)',[file,hash]);
    pending.push(file);
  }
  return pending;
}

export async function migrate(db) {
  await db.exec('BEGIN');
  try {
    const files = await applyMigrations(db);
    await db.exec('COMMIT');
    return files;
  } catch (error) {
    await db.exec('ROLLBACK');
    throw error;
  }
}
