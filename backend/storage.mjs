import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { requireLocal } from './local-only.mjs';

// The API issues opaque, write-only tickets. There is deliberately no static
// server for either directory. Publication belongs to the admin workflow.
export async function localStorageAdapter(root) {
  requireLocal();
  const dir = join(root, 'private');
  await mkdir(dir, { recursive: true, mode: 0o700 });
  await mkdir(join(root, 'published'), { recursive: true });
  function path(key) {
    if (!/^[a-f0-9-]{36}\.(raw|jpg)$/.test(key)) throw new Error('Invalid object key');
    return join(dir, key);
  }
  return {
    uploadUrl: (ticket) => '/local-uploads/' + ticket,
    read: (key) => readFile(path(key)),
    create: (key, data) => writeFile(path(key), data, { flag: 'wx', mode: 0o600 }),
    discardTemporary: (key) => unlink(path(key)),
  };
}
