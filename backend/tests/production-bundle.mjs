// Run after npm run build. This is a regression check for known development markers.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
const assets = new URL('../../frontend/dist/assets/', import.meta.url);
const files = (await readdir(assets)).filter((file) => file.endsWith('.js'));
assert.ok(files.length, 'Build the frontend before checking the production bundle.');
for (const file of files) {
  const js = await readFile(new URL(file, assets), 'utf8');
  for (const marker of [
    'Urban Pro Food Truck', 'PRIVATE_RC', 'owner@example.test', '919840012345',
    'support@moveonmotors.in', '1x00000000000000000000BB', 'XXXX.DUMMY.TOKEN.XXXX',
    'local-login', 'Use the temporary code', 'Enquiry saved locally',
    'Your details and files were saved on this computer', 'NEON_DEV_DATABASE_URL',
  ]) {
    assert.ok(!js.includes(marker), file + ' contains a local-only marker: ' + marker);
  }
}
console.log('Production bundle passed the development marker check.');
