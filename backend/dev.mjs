import { createServer } from 'vite';
import { startLocal } from './local.mjs';

import { localAdminAuth } from './admin-auth.mjs';
const auth = localAdminAuth();
const api = await startLocal(undefined, undefined, auth);
try {
  // Keep the original Host so the API can check the browser Origin.
  const proxy = { target: api.origin, changeOrigin: false };
  const vite = await createServer({
    define: { 'import.meta.env.LOCAL_LISTING_API': 'true' },
    server: {
      host: '127.0.0.1',
      port: 5174,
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
  console.log('Local listing form at http://127.0.0.1:5174/list-vehicle');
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
