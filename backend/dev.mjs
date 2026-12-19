import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { startLocal } from './local.mjs';

import { localAdminAuth } from './admin-auth.mjs';
import { requireLocal } from './local-only.mjs';

const host = '127.0.0.1';
const port = 5174;
const origin = `http://${host}:${port}`;
const listingUrl = origin + '/list-vehicle';

// Check the existing app before opening the same PGlite directory a second time.
async function alreadyRunning() {
  const options = { signal: AbortSignal.timeout(5000), redirect: 'error' };
  try {
    const page = await fetch(listingUrl, options);
    if (page.ok && (await page.text()).includes('<title>Moveon')) {
      const api = await fetch(origin + '/api/vehicles', options);
      if (api.ok && Array.isArray(await api.json())) return true;
    }
  } catch (error) {
    if (error.cause?.code === 'ECONNREFUSED') return false;
  }
  console.error(`Port ${port} is busy and the Moveon app could not be verified. Check the running server before retrying.`);
  process.exitCode = 1;
  return false;
}

requireLocal();
if (await alreadyRunning()) {
  console.log('Moveon is already running. Open', listingUrl);
} else if (!process.exitCode) {
  await runServer();
}

async function runServer() {
  const auth = localAdminAuth();
  const api = await startLocal(undefined, undefined, auth);
  try {
    // Keep the original Host so the API can check the browser Origin.
    const proxy = { target: api.origin, changeOrigin: false };
    const vite = await createServer({
      root: fileURLToPath(new URL('../frontend/', import.meta.url)),
      define: { 'import.meta.env.LOCAL_LISTING_API': 'true' },
      server: {
        host,
        port,
        strictPort: true,
        proxy: { '/api/': proxy, '/local-uploads/': proxy },
      },
    });
    await vite.listen();
    console.log('Local admin code (this run only)', auth.code);
    vite.printUrls();
    const {
      rows: [summary],
    } = await api.db.query(`SELECT
      (SELECT count(*) FROM moveon.listings WHERE status='submitted') AS requests,
      (SELECT count(*) FROM moveon.files WHERE verified_at IS NOT NULL) AS files`);
    console.log('Local database ·', summary.requests, 'submitted requests ·', summary.files, 'verified files');
    console.log('Local listing form at', listingUrl);
    async function shutdown() {
      await vite.close();
      await api.close();
    }
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  } catch (error) {
    await api.close();
    throw error;
  }
}
