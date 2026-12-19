import { rights } from './operations.mjs';
import { directory } from './directory.mjs';
import { receive } from './enquiries.mjs';
import { ownerCorrections } from './corrections.mjs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { ensure, RequestError } from './errors.mjs';
import { createSubmit, cityDirectory } from './submissions.mjs';
import { createUploads } from './uploads.mjs';
import { marketplace } from './marketplace.mjs';

async function readBytes(req, limit) {
  const parts = [];
  let total = 0;
  for await (const part of req.iterator({ destroyOnReturn: false })) {
    total += part.length;
    ensure(total <= limit, 413, 'Request too large.');
    parts.push(part);
  }
  return Buffer.concat(parts);
}

async function json(req) {
  ensure(req.headers['content-type']?.split(';')[0] === 'application/json', 415);
  const bytes = await readBytes(req, req.url.startsWith('/api/admin/ops/') ? 15 * 1024 * 1024 : 128 * 1024);
  let body;
  try {
    body = JSON.parse(bytes.toString());
  } catch {
    throw new RequestError(400, 'Expected JSON.');
  }
  ensure(body && typeof body === 'object' && !Array.isArray(body));
  return body;
}

function limiter() {
  const buckets = new Map();
  return (ip, route, max) => {
    const now = Date.now();
    for (const [key, b] of buckets) if (now >= b.until) buckets.delete(key);
    const key = ip + ' ' + route;
    if (!buckets.has(key)) buckets.set(key, { until: now + 60000, count: 0 });
    ensure(++buckets.get(key).count <= max, 429, 'Too many requests. Try again in a minute.');
  };
}

export async function listen({ db, storage, challenge, auth }) {
  const uploads = createUploads(db, storage, challenge);
  const cities = await cityDirectory();
  const correct = ownerCorrections({ db, storage, challenge, cities });
  const submit = await createSubmit(db, challenge, cities);
  const limit = limiter();
  const routes = new Map([
    ['/api/upload-sessions', [10, (_, body) => uploads.begin(body.turnstile)]],
    ['/api/uploads/presign', [60, (token, body) => uploads.presign(token, body)]],
    ['/api/uploads/verify', [60, (token, body) => uploads.verify(token, body.id)]],
    ['/api/listings', [12, submit]],
  ]);
  const market = marketplace({ db, storage, auth, json });
  async function dispatch(req, res) {
    const { headers, url, method } = req;
    const ip = req.socket.remoteAddress;
    ensure(/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(headers.host ?? ''), 403);
    ensure(!headers.origin || headers.origin === 'http://' + headers.host, 403);
    if (url === '/api/directory' && method === 'GET') return directory(db);
    if (url === '/api/local-login' && method === 'POST') {
      limit(ip, url, 20);
      return auth.login(await json(req), res, db);
    }
    if (url === '/api/enquiries' && method === 'POST') {
      limit(ip, url, 10);
      return receive(db, challenge, headers['idempotency-key'], await json(req), cities);
    }
    if (url === '/api/admin/submit-draft' && method === 'POST') {
      const { admin } = auth.authenticate(req);
      const access = await rights(async (sql, ...args) => (await db.query(sql, args)).rows, admin);
      ensure(
        ['vehicles', 'finance', 'owners', 'documents'].every((k) => access.includes(k)),
        403,
      );
      const body = await json(req);
      ensure(body.draft?.id, 422);
      return submit(
        /^Bearer ([0-9a-f]{64})$/.exec(headers.authorization ?? '')?.[1],
        headers['idempotency-key'],
        body,
        { ...body.draft, admin },
      );
    }
    if (url.startsWith('/api/admin/') || url.startsWith('/api/vehicles')) return market(req, res);
    const correction = /^\/api\/corrections\/([^/]+)\/(open|photo|submit)$/.exec(url);
    if (correction && method === 'POST') {
      limit(ip, 'correction-' + correction[2], correction[2] === 'photo' ? 120 : 24);
      return correct(
        correction[1],
        correction[2],
        await json(req),
        /^Bearer ([0-9a-f]{64})$/.exec(headers.authorization ?? '')?.[1],
        res,
      );
    }
    const put = /^\/local-uploads\/([a-f0-9]{64})$/.exec(url);
    if (put && method === 'PUT') {
      limit(ip, 'put', 60);
      return uploads.put(put[1], headers['content-type'], Number(headers['content-length']), (n) =>
        readBytes(req, n),
      );
    }
    const route = routes.get(url);
    ensure(method === 'POST' && route, 404, 'Not found.');
    limit(ip, url, route[0]);
    const token = /^Bearer ([0-9a-f]{64})$/.exec(headers.authorization ?? '')?.[1];
    const body = await json(req);
    if (url === '/api/listings') return submit(token, headers['idempotency-key'], body);
    return route[1](token, body);
  }
  const server = createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    try {
      const result = await dispatch(req, res);
      res.end(Buffer.isBuffer(result) ? result : JSON.stringify(result));
    } catch (error) {
      req.resume();
      if (error instanceof RequestError) {
        res.statusCode = error.status;
        res.end(JSON.stringify({ message: error.message, fields: error.fields }));
        return;
      }
      const conflict = error.code === '23505';
      const invalid = /^(22|23)/.test(error.code);
      res.statusCode = conflict ? 409 : invalid ? 422 : 500;
      if (!invalid) console.error('Listing request failed', error.code ?? error.name);
      res.end(
        JSON.stringify({
          message: invalid ? 'Check your details and uploads.' : 'Request failed. Please retry.',
        }),
      );
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server;
}
