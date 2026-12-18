import { mkdir, readFile, writeFile, unlink, copyFile } from 'node:fs/promises';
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
  const published = (key) => join(root, 'published', key);
  return {
    publish: (processed, key) => copyFile(path(processed), published(key)),
    publicPhoto: (key) => readFile(published(key)),
    withdraw: (key) =>
      unlink(published(key)).catch((e) => {
        if (e.code !== 'ENOENT') throw e;
      }),
    uploadUrl: (ticket) => '/local-uploads/' + ticket,
    read: (key) => readFile(path(key)),
    create: (key, data) => writeFile(path(key), data, { flag: 'wx', mode: 0o600 }),
    removePrivate: (key) =>
      unlink(path(key)).catch((e) => {
        if (e.code !== 'ENOENT') throw e;
      }),
    discardTemporary: (key) => unlink(path(key)),
  };
}
