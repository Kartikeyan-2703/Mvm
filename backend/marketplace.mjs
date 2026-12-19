import { session } from './uploads.mjs';
import { vehicleColumns, validate, cityDirectory } from './submissions.mjs';
import { directory, listingRules } from './directory.mjs';
import { consentKeys } from '../shared/listingValidation.ts';
import { rights, operations, context, settings } from './operations.mjs';
import { safeRemoval } from './rentals.mjs';
import { inbox } from './enquiries.mjs';
import { answers, reconcile, updateRates, issueLink } from './corrections.mjs';
import { revokeDocuments, finishRemovals } from './retention.mjs';
import { randomUUID } from 'node:crypto';
import { ensure } from './errors.mjs';
import { isUuid } from './uploads.mjs';
import { calculatePrice } from '../shared/pricing.ts';
const query =
  (db) =>
  async (sql, ...args) =>
    (await db.query(sql, args)).rows;
const files =
  ' FROM moveon.files f JOIN moveon.upload_sessions s ON s.id=f.session_id WHERE listing_id IS NOT NULL AND f.superseded_at IS NULL AND f.deleted_at IS NULL AND verified_at IS NOT NULL';
async function detail(q, id) {
  const [listing] = await q(
    'SELECT *,to_json(preferred_periods) AS preferred_periods_json FROM moveon.listings WHERE id=$1',
    id,
  );
  ensure(listing, 404);
  listing.preferred_periods = listing.preferred_periods_json;
  delete listing.preferred_periods_json;
  const [owner] = await q('SELECT * FROM moveon.owners WHERE id=$1', listing.owner_id);
  return {
    listing,
    defaults: Object.fromEntries(
      Object.entries(await settings(q)).filter(([k]) => /^(daily|weekly|monthly|event)/.test(k)),
    ),
    owner,
    hasDocuments:
      (
        await q(
          "SELECT 1 FROM moveon.files f JOIN moveon.upload_sessions s ON f.session_id=s.id WHERE s.listing_id=$1 AND f.kind='document' AND f.deleted_at IS NULL LIMIT 1",
          id,
        )
      ).length > 0,
    matches: await q(
      'SELECT id,full_name,mobile,email FROM moveon.owners WHERE id<>$1 AND (mobile=$2 OR lower(email)=lower($3)) AND id IN (SELECT owner_id FROM moveon.listings)',
      owner.id,
      owner.mobile,
      owner.email,
    ),
    files: await q(
      'SELECT f.id,kind,display_name,approved_by,cover,document_type,expiry' +
        files +
        ' AND listing_id=$1 ORDER BY position',
      id,
    ),
    rates: await q('SELECT * FROM moveon.rates WHERE listing_id=$1 ORDER BY period', id),
    notes: await q('SELECT * FROM moveon.admin_notes WHERE listing_id=$1 ORDER BY id DESC', id),
    history: await q(
      `SELECT changed_at AS time,admin_id,concat_ws(' → ',old_status,new_status) AS action,note FROM moveon.status_history WHERE listing_id=$1
 UNION ALL SELECT changed_at,NULL,'Updated '||period::text||' owner rate',concat(coalesce((old_paise/100.0)::numeric(20,2)::text,'Quote'),' to ',coalesce((new_paise/100.0)::numeric(20,2)::text,'Quote'),' INR') FROM moveon.rate_changes WHERE listing_id=$1
 UNION ALL SELECT created_at,admin_id,action,detail::text FROM moveon.admin_audit WHERE listing_id=$1 ORDER BY time DESC`,
      id,
    ),
    transitions: (
      await q(
        "SELECT target FROM unnest(enum_range(NULL::moveon.status)) target WHERE target <> 'submitted' AND moveon.allowed_transition($1::moveon.status,target)",
        listing.status,
      )
    ).map((r) => r.target),
  };
}
function visibleDetail(d, p) {
  if (!p.includes('finance') && !p.includes('pricing')) {
    d.rates = [];
    d.defaults = {};
    d.history = d.history.filter((h) => !/(price|rate|commission)/i.test(h.action));
  }
  if (!p.includes('documents')) {
    d.files = d.files.filter((f) => f.kind === 'photo');
    d.hasDocuments = false;
  }
  return d;
}
async function price(q, id, offered, list) {
  ensure(Array.isArray(list) && list.length === offered.length, 422);
  for (const rate of offered) {
    const item = list.find((i) => i?.period === rate.period);
    ensure(item && typeof item.quote === 'boolean', 422);
    if (item.quote) {
      ensure(rate.period === 'event', 422, 'Only event rentals may be quoted.');
      await q(
        'UPDATE moveon.rates SET quote_required=true,customer_paise=NULL,commission_type=NULL,commission_value=NULL,needs_recheck=false WHERE listing_id=$1 AND period=$2',
        id,
        rate.period,
      );
      continue;
    }
    ensure(
      rate.owner_paise != null && typeof item.commission === 'string' && typeof item.override === 'string',
      422,
    );
    const p = calculatePrice(Number(rate.owner_paise), item.type, item.commission, item.override);
    ensure(p && p.final >= Number(rate.owner_paise), 422, 'Customer price must cover the owner rate.');
    await q(
      'UPDATE moveon.rates SET commission_type=$3,commission_value=$4,customer_paise=$5,quote_required=false,needs_recheck=false WHERE listing_id=$1 AND period=$2',
      id,
      rate.period,
      item.type,
      item.type === 'fixed' ? p.units : item.commission,
      p.final,
    );
  }
}
// Public copy is owner supplied. Block recognizable contact information and the
// submitted registration even if it was repeated in a public field.
function checkCopy(listing, copy = listing) {
  const compact = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
  const plate = compact(listing.registration_number || '');
  for (const text of [copy.title, copy.summary, copy.description, listing.city, listing.style].filter(
    Boolean,
  )) {
    ensure(
      !/[^\s@]+@[^\s@]+|(?:\d[ ()+.-]*){10}/.test(text) &&
        !(plate.length >= 4 && compact(text).includes(plate)),
      422,
      'Remove contact details and registration numbers from public text.',
    );
  }
}
async function change(db, storage, id, admin, body) {
  const { action, reason } = body;
  const created = [],
    remove = [];
  let result;
  try {
    result = await db.transaction(async (tx) => {
      const q = query(tx);
      await context(q, admin, body);
      if (action === 'archived' || action === 'delete_documents')
        await safeRemoval(q, id, action === 'delete_documents');
      const [current] = await q('SELECT * FROM moveon.listings WHERE id=$1 FOR UPDATE', id);
      ensure(current, 404);
      ensure(
        current.revision === body.revision,
        409,
        'This request was already changed by another admin. Reload before continuing.',
      );
      const d = await detail(q, id);
      const audit = (event, data) =>
        q(
          'INSERT INTO moveon.admin_audit(listing_id,admin_id,action,detail) VALUES($1,$2,$3,$4)',
          id,
          admin,
          event,
          JSON.stringify(data),
        );
      let editToken;
      if (action === 'specifications') {
        ensure(
          current.status !== 'archived' && typeof reason === 'string' && reason.trim(),
          422,
          'Give the reason for this edit.',
        );
        const prior = await answers(tx, id, { respondent: current.owner_id });
        const data = {
          ...body.data,
          owner: prior.owner,
          consents: Object.fromEntries(consentKeys.map((k) => [k, true])),
        };
        const rules = listingRules(await directory(tx), await cityDirectory());
        const supported = rules.supportedLocation;
        rules.supportedLocation = (name, state) =>
          name === prior.owner.city || name === prior.vehicle.city || supported(name, state);
        rules.categories.push(current.category);
        rules.equipment.push(...current.equipment);
        validate(data, new Set(), rules);
        checkCopy({ ...data.vehicle });
        const changed = [];
        const active = await session(tx, body.session);
        await reconcile(tx, id, active.id, prior, data, changed);
        ensure(
          !changed.includes('photos') || current.status !== 'published',
          409,
          'Unpublish before replacing public photos.',
        );
        await updateRates(tx, id, prior.rates, data.rates);
        const review =
          changed.includes('documents') ||
          current.category !== data.vehicle.category ||
          current.ownership !== data.vehicle.ownership;
        const columns = vehicleColumns.map(
          (k, i) => k + '=$' + (i + 3) + (k === 'preferred_periods' ? '::text[]::moveon.period[]' : ''),
        );
        await q(
          'UPDATE moveon.listings SET review_required=review_required OR $2,' +
            columns.join(',') +
            ' WHERE id=$1',
          id,
          review,
          ...vehicleColumns.map((k) => data.vehicle[k] ?? null),
        );
        await audit('Edited specifications', { reason, changed });
      } else if (action === 'recheck') {
        ensure(current.review_required, 422);
        await q('UPDATE moveon.listings SET review_required=false WHERE id=$1', id);
        await audit('Rechecked ownership, category and documents', admin);
      } else if (action === 'rate_link') {
        ensure(
          ['approved', 'published', 'inactive'].includes(current.status),
          422,
          'Rate correction unavailable.',
        );
        editToken = await issueLink(q, id, admin, true);
        await audit('Issued private rate link', 'Previous link cancelled');
      } else if (action === 'delete_documents') {
        await revokeDocuments(q, current, admin, body.confirmed);
      } else if (action === 'renew_link') {
        ensure(current.status === 'more_info_required', 422, 'Request more information first.');
        editToken = await issueLink(q, id, admin);
        await audit('Replaced private link', 'Previous link cancelled');
      } else if (action === 'photo_order') {
        const photos = d.files.filter((f) => f.kind === 'photo');
        const order = body.order;
        ensure(
          current.status !== 'archived' &&
            Array.isArray(order) &&
            order.length === photos.length &&
            photos.every((f) => order.includes(f.id)),
          422,
        );
        for (const [i, file] of order.entries())
          await q('UPDATE moveon.files SET position=$2,cover=$3 WHERE id=$1', file, i, i === 0);
        await audit('Updated cover and order', order);
      } else if (action === 'note') {
        ensure(typeof body.note === 'string' && body.note.trim(), 422, 'Enter a note.');
        await q(
          'INSERT INTO moveon.admin_notes(listing_id,admin_id,note) VALUES($1,$2,$3)',
          id,
          admin,
          body.note.trim(),
        );
        await audit('Added note', body.note);
      } else if (action === 'link') {
        ensure(
          d.matches.some((o) => o.id === body.owner),
          422,
        );
        await q(
          'UPDATE moveon.listings SET respondent_id=coalesce(respondent_id,owner_id),owner_id=$2,review_required=true WHERE id=$1',
          id,
          body.owner,
        );
        await audit('Linked owner', { from: current.owner_id, to: body.owner });
      } else if (action === 'edit') {
        const { title, summary, description } = body;
        ensure(
          current.status !== 'archived' &&
            [title, summary, description].every((v) => typeof v === 'string' && v.trim()),
          422,
          'Complete the public text fields.',
        );
        checkCopy(current, body);
        await q(
          'UPDATE moveon.listings SET title=$2,summary=$3,description=$4 WHERE id=$1',
          id,
          title,
          summary,
          description,
        );
        await audit('Edited listing', { title, summary, description });
      } else if (action === 'price') {
        ensure(
          ['approved', 'inactive', 'published'].includes(current.status),
          422,
          'Approve before pricing.',
        );
        ensure(
          typeof reason === 'string' && reason.trim(),
          422,
          'Enter the reason for this pricing decision.',
        );
        await price(q, id, d.rates, body.rates);
        await audit('Reviewed prices', { reason, rates: body.rates });
      } else {
        ensure(d.transitions.includes(action), 422, 'This change is unavailable.');
        if (['rejected', 'more_info_required'].includes(action))
          ensure(typeof reason === 'string' && reason.trim(), 422, 'Give a reason for this decision.');
        if (action === 'published') {
          ensure(
            (
              await q(
                "SELECT id FROM moveon.owners WHERE id=$1 AND account='active' FOR SHARE",
                current.owner_id,
              )
            ).length,
            409,
            'Owner account is restricted or inactive.',
          );
          ensure(
            !current.review_required || !current.first_published_at,
            409,
            'Recheck changed details first.',
          );
          checkCopy(current);
          ensure(
            d.rates.every(
              (r) =>
                !r.needs_recheck && (r.customer_paise != null || (r.period === 'event' && r.quote_required)),
            ),
            422,
            'Set or recheck every customer price first.',
          );
          const photos = await q(
            'SELECT f.id,processed_key' +
              files +
              " AND listing_id=$1 AND kind='photo' AND processed_key IS NOT NULL",
            id,
          );
          await q(
            "UPDATE moveon.files SET approved_by=NULL WHERE session_id IN (SELECT id FROM moveon.upload_sessions WHERE listing_id=$1) AND kind='photo'",
            id,
          );
          const selected = photos.filter((p) => Array.isArray(body.photos) && body.photos.includes(p.id));
          ensure(
            selected.length && selected.length === body.photos.length,
            422,
            'Select approved photos to publish.',
          );
          for (const photo of selected) {
            const key = randomUUID() + '.jpg';
            await storage.publish(photo.processed_key, key);
            created.push(key);
            await q('UPDATE moveon.files SET approved_by=$2,public_key=$3 WHERE id=$1', photo.id, admin, key);
          }
          await audit('Approved photos', body.photos);
        } else if (current.status === 'published') {
          const previous = await q(
            'SELECT public_key' + files + ' AND listing_id=$1 AND public_key IS NOT NULL',
            id,
          );
          remove.push(...previous.map((p) => p.public_key));
          await q(
            'UPDATE moveon.files SET public_key=NULL WHERE session_id IN (SELECT id FROM moveon.upload_sessions WHERE listing_id=$1)',
            id,
          );
          await q('UPDATE moveon.listings SET featured=NULL WHERE id=$1', id);
        }
        await q('SELECT moveon.transition($1,$2,$3,$4)', id, action, admin, reason || null);
        if (action === 'more_info_required') editToken = await issueLink(q, id, admin);
      }
      await q('UPDATE moveon.listings SET updated_at=now(),revision=revision+1 WHERE id=$1', id);
      return { ...(await detail(q, id)), editToken };
    });
  } catch (e) {
    await Promise.all(created.map(storage.withdraw));
    throw e;
  }
  if (action === 'delete_documents') await finishRemovals(db, storage);
  await Promise.all(remove.map(storage.withdraw));
  return result;
}
export function marketplace({ db, storage, auth, json }) {
  const q = query(db);
  return async (req, res) => {
    const { url, method } = req;
    const get = method === 'GET';
    function image(bytes, mime = 'image/jpeg') {
      res.setHeader('Content-Type', mime);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'");
      return bytes;
    }
    if (get && url === '/api/vehicles')
      return q(
        `SELECT v.*,l.featured,
        EXISTS(SELECT 1 FROM moveon.operations WHERE listing_id=v.id AND status='active' AND data->>'end'<to_char(now() AT TIME ZONE 'Asia/Kolkata','YYYY-MM-DD')) OR EXISTS(SELECT 1 FROM moveon.reserved_days WHERE listing_id=v.id AND day=(now() AT TIME ZONE 'Asia/Kolkata')::date AND (expires IS NULL OR expires>now())) AS unavailable,
        CASE
          WHEN EXISTS(SELECT 1 FROM moveon.operations WHERE listing_id=v.id AND status='active' AND data->>'end'<to_char(now() AT TIME ZONE 'Asia/Kolkata','YYYY-MM-DD')) THEN NULL
          WHEN EXISTS(SELECT 1 FROM moveon.reserved_days WHERE listing_id=v.id AND day=(now() AT TIME ZONE 'Asia/Kolkata')::date AND (expires IS NULL OR expires>now())) THEN (
            SELECT g.day::date::text
            FROM generate_series(
              GREATEST((now() AT TIME ZONE 'Asia/Kolkata')::date + 1, COALESCE(l.available_from, (now() AT TIME ZONE 'Asia/Kolkata')::date + 1)),
              GREATEST((now() AT TIME ZONE 'Asia/Kolkata')::date + 1, COALESCE(l.available_from, (now() AT TIME ZONE 'Asia/Kolkata')::date + 1)) + 365,
              interval '1 day'
            ) AS g(day)
            WHERE NOT EXISTS(
              SELECT 1 FROM moveon.reserved_days r
              WHERE r.listing_id=v.id AND r.day=g.day::date AND (r.expires IS NULL OR r.expires>now())
            )
            ORDER BY g.day
            LIMIT 1
          )
          ELSE NULL
        END AS next_available_date
        FROM moveon.catalogue v JOIN moveon.listings l USING(id) ORDER BY l.featured NULLS LAST,l.submitted_at DESC`,
      );
    if (get && url.startsWith('/api/vehicles/photos/')) {
      const key = url.split('/').at(-1);
      ensure(
        /^[a-f0-9-]{36}\.jpg$/.test(key) &&
          (await q('SELECT id FROM moveon.catalogue WHERE photos ? $1', key)).length,
        404,
      );
      return image(await storage.publicPhoto(key));
    }
    ensure(url.startsWith('/api/admin/'), 404);
    const user = await auth.authenticate(req);
    const { admin } = user;
    const path = url.slice('/api/admin/'.length);
    const p = await rights(q, admin);
    if (path.startsWith('ops/')) {
      const [route, params] = path.slice(4).split('?');
      ensure(get || method === 'POST', 405);
      return operations(
        db,
        auth,
        user,
        route,
        get ? undefined : await json(req),
        Object.fromEntries(new URLSearchParams(params)),
        res,
      );
    }
    if (!['me', 'logout'].includes(path)) {
      const permission = path.startsWith('enquiries')
        ? 'enquiries'
        : /^(links|documents)\//.test(path)
          ? 'documents'
          : 'vehicles';
      ensure(p.includes(permission), 403, 'Permission denied.');
      if (path === 'notifications' && get && !p.includes('notifications')) return [];
      if (path.startsWith('read/')) ensure(p.includes('notifications'), 403);
      if (permission === 'documents') ensure(p.includes('vehicles'), 403);
      if (path.startsWith('requests/'))
        ensure(p.includes('owners'), 403, 'Vehicle review requires owner access.');
    }
    if (path === 'enquiries' && get) return inbox(db, admin);
    if (/^enquiries\/[a-f0-9-]{36}$/.test(path) && (get || method === 'POST'))
      return inbox(db, admin, path.split('/')[1], get ? undefined : await json(req));
    if (get && path === 'me') return { admin };
    if (method === 'POST' && path === 'logout') return auth.logout(req, res);
    if (get && path === 'enquiries/count')
      return (await q("SELECT count(*)::int AS count FROM moveon.enquiries WHERE status='new'"))[0];
    if (get && path === 'requests')
      return q(`SELECT l.id,l.title,l.category,l.status,l.city,l.reference,l.submitted_at,o.full_name,
 (SELECT f.id FROM moveon.files f JOIN moveon.upload_sessions s ON s.id=f.session_id WHERE s.listing_id=l.id AND f.superseded_at IS NULL AND f.cover LIMIT 1) AS photo
 FROM moveon.listings l JOIN moveon.owners o ON o.id=l.owner_id ORDER BY submitted_at DESC,l.id`);
    if (get && path === 'notifications')
      return q(
        `SELECT n.id,n.listing_id,r.read_at FROM moveon.notifications n
 LEFT JOIN moveon.notification_reads r ON r.notification_id=n.id AND r.admin_id=$1 ORDER BY n.id DESC`,
        admin,
      );
    const [kind, key, sub] = path.split('/');
    if (kind === 'read' && method === 'POST' && /^\d+$/.test(key)) {
      await q(
        'INSERT INTO moveon.notification_reads(notification_id,admin_id) VALUES($1,$2) ON CONFLICT DO NOTHING',
        key,
        admin,
      );
      return {};
    }
    if (kind === 'documents' && get) {
      const id = auth.resolve(user, key);
      const [doc] = await q(
        'SELECT listing_id,private_key,content_type' + files + " AND f.id=$1 AND kind='document'",
        id,
      );
      ensure(doc, 404);
      const bytes = await storage.read(doc.private_key);
      await q(
        "INSERT INTO moveon.admin_audit(listing_id,admin_id,action,file_id,detail) VALUES($1,$2,'Viewed document',$3,$4)",
        doc.listing_id,
        admin,
        id,
        JSON.stringify(id),
      );
      return image(bytes, doc.content_type);
    }
    ensure(isUuid(key), 404);
    if (kind === 'links' && method === 'POST') {
      ensure((await q('SELECT f.id' + files + " AND kind='document' AND f.id=$1", key)).length, 404);
      return { url: '/api/admin/documents/' + auth.grant(user, key) };
    }
    if (kind === 'photos' && get) {
      const [photo] = await q('SELECT processed_key' + files + " AND kind='photo' AND f.id=$1", key);
      ensure(photo, 404);
      return image(await storage.read(photo.processed_key));
    }
    if (kind === 'specifications' && get) {
      ensure(
        ['owners', 'vehicles', 'finance', 'documents'].every((k) => p.includes(k)),
        403,
      );
      return db.transaction(async (tx) => {
        const [l] = await query(tx)(
          'SELECT owner_id AS respondent,revision FROM moveon.listings WHERE id=$1',
          key,
        );
        ensure(l, 404);
        return { ...(await answers(tx, key, l)), revision: l.revision };
      });
    }
    if (kind === 'requests' && get && sub === 'preview') {
      return db.transaction(async (tx) => {
        const d = await detail(query(tx), key);
        const l = d.listing;
        return {
          id: l.id,
          reference: l.reference,
          title: l.title,
          category: l.category,
          city: l.city,
          summary: l.summary,
          description: l.description,
          dimensions: [l.length, l.width, l.height].join(' × ') + ' ' + l.dimension_unit,
          condition: l.condition,
          equipment: l.equipment,
          power_sources: l.power_sources,
          water: l.fresh_tank || l.external_water,
          electrical: l.electrical,
          event_use: l.event_use,
          business_use: l.business_use,
          availability: l.availability,
          available_from: l.available_from,
          deposit_paise: l.deposit_paise,
          photos: d.files
            .filter((f) => f.kind === 'photo' && (l.status !== 'published' || f.approved_by))
            .map((f) => ({ id: f.id, url: '/api/admin/photos/' + f.id, cover: f.cover })),
          prices: d.rates.map((r) => ({
            period: r.period,
            quoteRequired: r.quote_required,
            customerPaise: r.quote_required ? null : r.customer_paise,
          })),
        };
      });
    }
    if (kind === 'requests' && get)
      return visibleDetail(await db.transaction((tx) => detail(query(tx), key)), p);
    if (kind === 'requests' && method === 'POST') {
      const body = await json(req);
      if (['specifications', 'delete_documents', 'recheck'].includes(body.action))
        ensure(p.includes('documents'), 403);
      if (['approved', 'published'].includes(body.action)) ensure(p.includes('approve'), 403);
      if (['price', 'specifications', 'rate_link'].includes(body.action)) ensure(p.includes('pricing'), 403);
      if (body.action === 'delete_documents') ensure(p.includes('deleteDocuments'), 403);
      return visibleDetail(await change(db, storage, key, admin, body), p);
    }
    ensure(false, 404);
  };
}
