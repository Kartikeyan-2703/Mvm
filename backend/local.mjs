import {finishRemovals} from './retention.mjs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDatabase, migrate } from './database.mjs';
import { localStorageAdapter } from './storage.mjs';
import { testTurnstile } from './turnstile.mjs';
import { requireLocal } from './local-only.mjs';
import { listen } from './api.mjs';
import { localAdminAuth } from './admin-auth.mjs';

export async function startLocal(
  root = fileURLToPath(new URL('.', import.meta.url)),
  challenge = testTurnstile(),
  auth = localAdminAuth(),
) {
  requireLocal();
  const db = await connectDatabase(undefined, join(root, '.pglite'));
  try {
    await migrate(db);
    const storage = await localStorageAdapter(join(root, '.storage'));
    await finishRemovals(db,storage);
    const server = await listen({ db, storage, challenge, auth });
    return {
      db,
      origin: 'http://127.0.0.1:' + server.address().port,
      async close() {
        await new Promise((resolve) => server.close(resolve));
        await db.close();
      },
    };
  } catch (error) {
    await db.close();
    throw error;
  }
}
