import { hash } from './uploads.mjs';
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
    async login({ name, password }, res, db) {
      ensure(
        typeof password === 'string' && typeof name === 'string' && /^[a-zA-Z0-9_-]{2,32}$/.test(name),
        401,
        'Check the local admin name and code.',
      );
      const id = randomBytes(32).toString('hex');
      const user = { admin: 'local:' + name.toLowerCase(), expires: now() + 8 * 3600000, links: new Map() };
      await db.transaction(async (tx) => {
        await tx.query('SELECT pg_advisory_xact_lock(7061)');
        if (password === code)
          await tx.query(
            'INSERT INTO moveon.staff(id,super) SELECT $1,true WHERE NOT EXISTS(SELECT 1 FROM moveon.staff)',
            [user.admin],
          );
        const {
          rows: [staff],
        } = await tx.query('SELECT * FROM moveon.staff WHERE id=$1 AND active', [user.admin]);
        ensure(
          staff &&
            (staff.credential ? hash(password).toString('hex') === staff.credential : password === code),
          401,
          'Check the local admin name and code.',
        );
        await tx.query(
          "INSERT INTO moveon.activity(admin,section,record,action) VALUES($1,'staff',$1,'Login')",
          [user.admin],
        );
      });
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
