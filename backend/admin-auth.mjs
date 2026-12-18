import { randomBytes } from 'node:crypto';
import { requireLocal } from './local-only.mjs';
import { ensure } from './errors.mjs';

export function localAdminAuth(now = Date.now) {
  requireLocal();
  const code = randomBytes(12).toString('hex');
  const sessions = new Map();
  const cookie = 'moveon_local_admin';
  const token = (req) =>
    req.headers.cookie
      ?.split('; ')
      .find((v) => v.startsWith(cookie + '='))
      ?.slice(cookie.length + 1);
  const issue = (res, v, age) =>
    res.setHeader(
      'Set-Cookie',
      cookie + '=' + v + '; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=' + age,
    );
  return {
    code,
    login({ name, password }, res) {
      ensure(
        password === code && typeof name === 'string' && /^[a-zA-Z0-9_-]{2,32}$/.test(name),
        401,
        'Check the local admin name and code.',
      );
      const id = randomBytes(32).toString('hex');
      const user = { admin: 'local:' + name.toLowerCase(), expires: now() + 8 * 3600000, links: new Map() };
      sessions.set(id, user);
      issue(res, id, 28800);
      return { admin: user.admin };
    },
    authenticate(req) {
      const user = sessions.get(token(req));
      ensure(user && user.expires > now(), 401, 'Sign in to access listing requests.');
      return user;
    },
    logout(req, res) {
      sessions.delete(token(req));
      issue(res, '', 0);
      return {};
    },
    grant(user, id) {
      const key = randomBytes(32).toString('hex');
      user.links.set(key, { id, expires: now() + 300000 });
      return key;
    },
    resolve(user, key) {
      const link = user.links.get(key);
      ensure(link && link.expires > now(), 403, 'Document link expired or invalid.');
      return link.id;
    },
  };
}
