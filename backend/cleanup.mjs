import { createServer } from 'node:net';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { connectDatabase, migrate } from './database.mjs';
import { localStorageAdapter } from './storage.mjs';
import { cleanupAbandoned } from './retention.mjs';
import { requireLocal } from './local-only.mjs';

requireLocal();
// Keep the local Vite process and the offline PGlite job mutually exclusive.
const guard = createServer((socket) => socket.destroy());
guard.listen(5174, '127.0.0.1');
try {
  await once(guard, 'listening').catch(() => {
    throw Error('Stop dev:local before running cleanup.');
  });
  const db = await connectDatabase(undefined, fileURLToPath(new URL('.pglite', import.meta.url)));
  try {
    await migrate(db);
    const storage = await localStorageAdapter(fileURLToPath(new URL('.storage', import.meta.url)));
    console.log('Abandoned uploads removed', await cleanupAbandoned(db, storage));
  } finally {
    await db.close();
  }
} finally {
  guard.close();
}
