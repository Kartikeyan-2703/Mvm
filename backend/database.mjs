// Phase 1 migration/test connection. Never bundle either driver into the frontend.
import { requireLocal } from './local-only.mjs';

export async function connectDatabase(connectionString, localPath) {
  if (!connectionString) {
    requireLocal();
    const { PGlite } = await import('@electric-sql/pglite');
    return new PGlite(localPath);
  }
  const url = new URL(connectionString);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
      !url.hostname.endsWith('.neon.tech') || url.hostname.includes('-pooler.')) {
    throw new Error('Use a direct Neon development endpoint, not a pooled connection');
  }
  const { Client } = await import('pg');
  const client = new Client({
    host: url.hostname, port: Number(url.port || 5432),
    database: decodeURIComponent(url.pathname.slice(1)),
    user: decodeURIComponent(url.username), password: decodeURIComponent(url.password),
    ssl: { rejectUnauthorized: true }, enableChannelBinding: true, connectionTimeoutMillis: 15000,
  });
  await client.connect();
  return directConnection(client);
}

// One dedicated client per command. Queue transactions so BEGIN/COMMIT never interleave.
export function directConnection(client) {
  let tail = Promise.resolve();
  return {
    exec: sql => client.query(sql),
    query: (sql, params) => client.query(sql, params),
    transaction(work) {
      const result = tail.then(async () => {
        await client.query('BEGIN');
        try {
          const value = await work(client);
          await client.query('COMMIT');
          return value;
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        }
      });
      tail = result.catch(() => {});
      return result;
    },
    close: () => tail.then(() => client.end()),
  };
}

export { applyMigrations, migrate } from '../database/migrations.mjs';
