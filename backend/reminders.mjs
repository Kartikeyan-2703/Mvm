import { createServer } from 'node:net';
import { once } from 'node:events';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { connectDatabase, migrate } from './database.mjs';
import { runReminders } from './operations.mjs';
import { requireLocal } from './local-only.mjs';

export { runReminders };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const remoteUrl = process.env.DATABASE_URL;
  if (!remoteUrl) {
    requireLocal();
    const guard = createServer((socket) => socket.destroy());
    guard.listen(5174, '127.0.0.1');
    try {
      await once(guard, 'listening').catch(() => {
        throw Error('Stop dev:local before running local reminders.');
      });
      const db = await connectDatabase(undefined, fileURLToPath(new URL('.pglite', import.meta.url)));
      try {
        await migrate(db);
        console.log('Reminders created', await runReminders(db));
      } finally {
        await db.close();
      }
    } finally {
      guard.close();
    }
  } else {
    const db = await connectDatabase(remoteUrl);
    try {
      await migrate(db);
      console.log('Reminders created', await runReminders(db));
    } finally {
      await db.close();
    }
  }
}
