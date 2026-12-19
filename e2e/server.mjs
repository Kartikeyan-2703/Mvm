import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { startLocal } from '../backend/local.mjs';
import { localAdminAuth } from '../backend/admin-auth.mjs';

const dataDir = mkdtempSync(join(tmpdir(), 'moveon-pw-data-'));
const metaPath = join(tmpdir(), 'moveon-pw-meta.json');
const auth = localAdminAuth();
const api = await startLocal(dataDir, async () => {}, auth);

const proxy = { target: api.origin, changeOrigin: false };
const vite = await createServer({
  root: fileURLToPath(new URL('../frontend/', import.meta.url)),
  define: { 'import.meta.env.LOCAL_LISTING_API': 'true' },
  server: {
    host: '127.0.0.1',
    port: 5176,
    strictPort: true,
    proxy: { '/api/': proxy, '/local-uploads/': proxy },
  },
});
await vite.listen();

writeFileSync(
  metaPath,
  JSON.stringify({
    origin: 'http://127.0.0.1:5176',
    apiOrigin: api.origin,
    adminCode: auth.code,
    dataDir,
  }),
);

async function cleanup() {
  try {
    await vite.close();
  } catch {
    // ignore
  }
  try {
    await api.close();
  } catch {
    // ignore
  }
  try {
    rmSync(metaPath, { force: true });
    rmSync(dataDir, { recursive: true, force: true });
  } catch {
    // ignore
  }
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
