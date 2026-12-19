import { recordMail } from './local-mail.mjs';
import { randomBytes } from 'node:crypto';
import { ensure } from './errors.mjs';
import { hash, isUuid } from './uploads.mjs';
import { rental, movement, required, revision, create, save, totals, add } from './rentals.mjs';
import { enquiryStates, openEnquiryStates, today } from '../shared/enquiries.ts';
const sections = [
  'dashboard',
  'vehicles',
  'enquiries',
  'bookings',
  'owners',
  'customers',
  'finance',
  'calendar',
  'options',
  'locations',
  'content',
  'notifications',
  'settings',
  'documents',
  'export',
  'approve',
  'pricing',
  'deleteDocuments',
  'recordFinance',
  'manageStaff',
];
export async function rights(q, admin) {
  const [s] = await q('SELECT active,super,permissions FROM moveon.staff WHERE id=$1', admin);
  ensure(s?.active, 401, 'Sign in again.');
  return s.super ? [...sections, 'staff', 'activity'] : s.permissions;
}
const allowed = (p, k) => ensure(p.includes(k), 403, 'Permission required for ' + k + '.');
export async function settings(q) {
  return (await q("SELECT data FROM moveon.operations WHERE section='settings' LIMIT 1"))[0]?.data || {};
}
const ref = { locations: 'LOC', options: 'OPT', settings: 'SET', content: 'WEB', drafts: 'DFT' };
export async function context(q, admin, b) {
  await q(
    "SELECT set_config('moveon.actor',$1,true),set_config('moveon.action',$2,true),set_config('moveon.reason',$3,true)",
    admin,
    b.action || 'Save',
    b.reason || b.note || '',
  );
}
async function mutate(q, section, b, p, admin) {
  const config = await settings(q);
  if (section === 'drafts' && b.action === 'answers') {
    const [r] = await q(
      "SELECT * FROM moveon.operations WHERE id=$1 AND section='drafts' AND status='draft' FOR UPDATE",
      b.id,
    );
    revision(r, b);
    ensure(
      b.answers &&
        Object.values(b.answers).every(
          (v) => typeof v === 'string' || (Array.isArray(v) && v.every((x) => typeof x === 'string')),
        ),
      422,
    );
    return save(q, r, 'draft', { ...r.data, answers: b.answers });
  }
  if (section === 'staff') {
    const id = b.id || 'local:' + required(b.name).toLowerCase();
    ensure(
      /^local:[a-z0-9_-]{2,32}$/.test(id) && id !== admin,
      403,
      'Check the username. You cannot edit your own access.',
    );
    await q('SELECT pg_advisory_xact_lock(7061)');
    const defaults = ['vehicles', 'enquiries', 'owners', 'customers', 'bookings', 'calendar', 'approve'];
    const permissions =
      !b.id && !sections.some((k) => Object.hasOwn(b, k)) ? defaults : sections.filter((x) => b[x] === true);
    if (!p.includes('staff')) {
      ensure(!b.super && permissions.every((k) => k !== 'manageStaff' && p.includes(k)), 403);
      if (b.id) {
        const [targetUser] = await q('SELECT super,permissions FROM moveon.staff WHERE id=$1', id);
        ensure(
          targetUser &&
            !targetUser.super &&
            targetUser.permissions.every((k) => k !== 'manageStaff' && p.includes(k)),
          403,
        );
      }
    }
    if (!b.id) {
      const code = randomBytes(20).toString('hex');
      await q(
        'INSERT INTO moveon.staff(id,credential,super,permissions) VALUES($1,$2,$3,$4)',
        id,
        hash(code).toString('hex'),
        b.super === true,
        permissions,
      );
      return { id, code };
    }
    const [old] = await q('SELECT revision,credential FROM moveon.staff WHERE id=$1 FOR UPDATE', id);
    revision(old, b);
    ensure(old.credential, 403, 'The local console account must remain active.');
    await q(
      'UPDATE moveon.staff SET revision=revision+1,super=$2,active=$3,permissions=$4 WHERE id=$1',
      id,
      b.super === true,
      b.active === true,
      permissions,
    );
    ensure((await q('SELECT id FROM moveon.staff WHERE super AND active')).length, 409);
    return { id };
  }
  if (section === 'notifications') {
    const [e] = await q('SELECT section FROM moveon.activity WHERE id=$1', b.id);
    allowed(p, target(e?.section));
    if (b.action === 'retry') {
      allowed(p, 'settings');
      const [event] = await q(
        "SELECT a.id,a.action,a.section,a.after_value->>'reference' AS reference,a.after_value->>'status' AS status,a.after_value->>'assigned' AS assigned,l.failure,l.attempt FROM moveon.activity a JOIN moveon.delivery_log l ON l.event=a.id WHERE a.id=$1 ORDER BY l.attempt DESC LIMIT 1",
        b.id,
      );
      ensure(event, 404);
      await recordMail(q, resolveMailConfig(config, event).config, event, true);
      return {};
    }
    await q('INSERT INTO moveon.seen VALUES($1,$2) ON CONFLICT DO NOTHING', b.id, admin);
    return {};
  }
  if (section === 'finance' && b.file) allowed(p, 'documents');
  if (section === 'finance') return movement(q, b, admin, p.includes('staff'), config);
  if (section === 'calendar' || section === 'bookings') {
    if (b.file) allowed(p, 'documents');
    ensure(
      section === 'calendar'
        ? ['block', 'release'].includes(b.action)
        : !['block', 'release'].includes(b.action),
      403,
    );
    if (b.enquiry_id) allowed(p, 'enquiries');
    if (b.action === 'create' && b.customer_id) allowed(p, 'customers');
    if (
      b.refundDue || (b.action === 'create' && Number(b.tax || 0) !== 0) ||
      (b.action === 'cancel' && (Number(b.fee || 0) || Number(b.ownerFee || 0)))
    ) {
      allowed(p, 'finance');
      allowed(p, 'recordFinance');
    }
    return rental(q, b, admin, config, p.includes('finance') && p.includes('recordFinance'));
  }
  if (section === 'enquiries') {
    const [e] = await q('SELECT * FROM moveon.enquiries WHERE id=$1 FOR UPDATE', b.id);
    revision(e, b);
    ensure(e.status !== 'converted' && b.status !== 'converted', 409, 'Already converted.');
    ensure(enquiryStates.includes(b.status), 422, 'Choose a valid enquiry status.');
    const closing = ['closed', 'cancelled'].includes(b.status);
    const reopening = ['closed', 'cancelled'].includes(e.status);
    if (reopening)
      ensure(openEnquiryStates.includes(b.status), 409, 'Reopen to an active open enquiry status.');
    if (closing || reopening) required(b.reason);
    if (b.assigned)
      ensure((await q('SELECT 1 FROM moveon.staff WHERE active AND id=$1', b.assigned)).length, 422);
    await q(
      'UPDATE moveon.enquiries SET status=$2,assigned=$3,follow_up=$4,revision=revision+1 WHERE id=$1',
      b.id,
      b.status,
      b.assigned || null,
      b.follow_up || null,
    );
    await q(
      'INSERT INTO moveon.enquiry_history(enquiry_id,admin_id,status,note) VALUES($1,$2,$3,$4)',
      b.id,
      admin,
      b.status,
      [b.note, b.reason].filter(Boolean).join(' · '),
    );
    return { id: b.id };
  }
  if (section === 'fleet') {
    const [l] = await q('SELECT * FROM moveon.listings WHERE id=$1 FOR UPDATE', b.id);
    revision(l, b);
    ensure(!b.featured || l.status === 'published', 422, 'Publish before featuring.');
    await q(
      'UPDATE moveon.listings SET featured=$2,updated_at=now(),revision=revision+1 WHERE id=$1',
      b.id,
      b.featured || null,
    );
    return { id: b.id };
  }
  if (section === 'owners' || section === 'customers') {
    const owner = section === 'owners';
    if (b.account !== 'active' || b.verification === 'rejected') required(b.reason);
    if (b.id) {
      const [old] = await q('SELECT * FROM moveon.' + section + ' WHERE id=$1 FOR UPDATE', b.id);
      revision(old, b);
      if (owner && b.account !== 'active' && !b.confirm) {
        const [affected] = await q(
          "SELECT (SELECT count(*) FROM moveon.listings WHERE owner_id=$1 AND status='published') AS live,(SELECT count(*) FROM moveon.operations WHERE owner_id=$1 AND status IN ('confirmed','active')) AS rentals",
          b.id,
        );
        ensure(
          !Number(affected.live) && !Number(affected.rentals),
          409,
          affected.live +
            ' published vehicles and ' +
            affected.rentals +
            ' open rentals. Confirm to continue.',
        );
      }
      if (b.linked_to) {
        ensure(
          (
            await q(
              owner
                ? 'SELECT 1 FROM moveon.owners WHERE id=$1 AND linked_to IS NULL AND id<>$2 AND (mobile=$3 OR lower(email)=lower($4))'
                : 'SELECT 1 FROM moveon.customers WHERE id=$1 AND linked_to IS NULL AND id<>$2 AND (phone=$3 OR lower(email)=lower($4))',
              b.linked_to,
              b.id,
              old.phone || old.mobile,
              old.email,
            )
          ).length,
          422,
          owner ? 'Select a matching owner.' : 'Select a matching customer.',
        );
      }
    }
    ensure(['active', 'inactive', 'restricted'].includes(b.account), 422);
    const fields = owner
      ? [
          'full_name',
          'mobile',
          'whatsapp',
          'email',
          'address',
          'city',
          'state',
          'pin',
          'owner_type',
          'business_name',
          'business_contact',
          'contact_preference',
          'verification',
          'account',
          'notes',
          'linked_to',
        ]
      : ['name', 'phone', 'email', 'city', 'preferences', 'account', 'notes', 'linked_to'];
    const args = fields.map((f) => b[f] || null);
    if (owner)
      ensure(
        ['new', 'verification pending', 'needs information', 'verified', 'rejected'].includes(b.verification),
        422,
      );
    const sql = b.id
      ? 'UPDATE moveon.' +
        section +
        ' SET revision=revision+1,' +
        fields.map((k, i) => k + '=$' + (i + 1)).join(',') +
        ' WHERE id=$' +
        (args.length + 1)
      : 'INSERT INTO moveon.' +
        section +
        '(' +
        fields.join(',') +
        ') VALUES(' +
        fields.map((_, i) => '$' + (i + 1)).join(',') +
        ')';
    return (await q(sql + ' RETURNING id', ...args, ...(b.id ? [b.id] : [])))[0];
  }
  ensure(Object.hasOwn(ref, section), 403);
  const data = {};
  const fields = {
    locations: 'name state areas description accepts',
    options: 'name label group position visible',
    drafts: 'name notes owner_id category city',
    settings:
      'phone whatsapp email address monthDays advancePercent dueDays refundDays reminderDays holdMinutes signed paid minPhotos maxPhotos fileMB linkDays daily weekly monthly event dailyRule weeklyRule monthlyRule eventRule recipients template',
    content: 'name text image effective',
  };
  for (const k of fields[section].split(' ')) {
    const v = b[k] || '';
    ensure(typeof v === 'string' && v.length <= 12000 && !/[<>]/.test(v), 422, 'Use plain text only.');
    data[k] = v.trim();
  }
  if (section === 'settings' && b.notificationRules != null && b.notificationRules !== '') {
    let parsed = b.notificationRules;
    if (typeof parsed === 'string') {
      try {
        parsed = JSON.parse(parsed);
      } catch {
        ensure(false, 422, 'Check notification rules format.');
      }
    }
    ensure(parsed && typeof parsed === 'object' && !Array.isArray(parsed), 422, 'Check notification rules.');
    const cleanRules = {};
    for (const [typeKey, rule] of Object.entries(parsed)) {
      if (!rule || typeof rule !== 'object') continue;
      ensure(/^[a-z0-9_]{2,40}$/.test(typeKey), 422);
      const recipients = String(rule.recipients || '').trim();
      const template = String(rule.template || '').trim();
      ensure(
        recipients.length <= 2000 && template.length <= 2000 && !/[<>]/.test(recipients + template),
        422,
        'Use plain text only in notification rules.',
      );
      if (recipients || template) cleanRules[typeKey] = { recipients, template };
    }
    data.notificationRules = cleanRules;
  }
  if (section === 'settings') {
    for (const name of ['signed', 'paid'])
      ensure(!data[name] || ['yes', 'no'].includes(data[name]), 422, 'Choose yes or no.');
    for (const name of ['daily', 'weekly', 'monthly', 'event'])
      ensure(
        !data[name] || ['percent', 'fixed'].includes(data[name + 'Rule']),
        422,
        'Choose a commission type.',
      );
    b.status = 'active';
    data.name = 'Marketplace';
    for (const k of [
      'monthDays',
      'advancePercent',
      'dueDays',
      'refundDays',
      'reminderDays',
      'holdMinutes',
      'minPhotos',
      'maxPhotos',
      'fileMB',
      'linkDays',
      'daily',
      'weekly',
      'monthly',
      'event',
    ])
      ensure(!data[k] || /^\d{1,6}$/.test(data[k]), 422, 'Check ' + k);
    ensure(
      !data.monthDays || (+data.monthDays >= 28 && +data.monthDays <= 31),
      422,
      'Use 28 to 31 days for monthly pricing.',
    );
    ensure(
      !data.linkDays || (+data.linkDays >= 1 && +data.linkDays <= 7),
      422,
      'Edit links may last 1 to 7 days.',
    );
    ensure(
      +(data.fileMB || 10) >= 1 &&
        +(data.holdMinutes || 1440) >= 1 &&
        +(data.minPhotos || 3) >= 3 &&
        +data.advancePercent <= 100 &&
        +(data.minPhotos || 3) <= +(data.maxPhotos || 15) &&
        +(data.maxPhotos || 15) <= 15 &&
        +(data.fileMB || 10) <= 10,
      422,
      'Check limits.',
    );
  } else required(data.name);
  let status = section === 'drafts' || section === 'content' ? 'draft' : b.status;
  ensure(['active', 'inactive', 'draft'].includes(status), 422);
  if (section === 'locations') {
    required(data.state);
    ensure(['yes', 'no'].includes(data.accepts), 422, 'Choose whether to accept listings.');
    if (status === 'inactive' && !b.confirm) {
      const [affected] = await q(
        "SELECT (SELECT count(*) FROM moveon.listings WHERE lower(city)=lower($1)) AS vehicles,(SELECT count(*) FROM moveon.operations WHERE section='bookings' AND lower(data->>'city')=lower($1)) AS bookings",
        data.name,
      );
      ensure(
        !Number(affected.vehicles) && !Number(affected.bookings),
        409,
        affected.vehicles + ' listings and ' + affected.bookings + ' bookings remain. Confirm to continue.',
      );
    }
  }
  if (section === 'content') {
    ensure(
      ['Homepage', 'How It Works', 'FAQ', 'Contact', 'Terms & Conditions', 'Privacy Policy'].includes(
        data.name,
      ),
      422,
    );
    if (!data.effective) data.effective = today();
  }
  if (section === 'options')
    ensure(
      [
        'category',
        'cooking',
        'storage',
        'preparation and serving',
        'cleaning and safety',
        'electrical',
        'water and sanitation',
      ].includes(data.group) &&
        ['yes', 'no'].includes(data.visible) &&
        /^\d{1,6}$/.test(data.position),
      422,
      'Check group, visibility and order.',
    );
  if (section === 'options')
    ensure(
      /^[a-z][a-z0-9_]{1,59}$/.test(data.name),
      422,
      'Use lowercase letters and underscores for the option key.',
    );
  if (section === 'content' && data.image)
    ensure(
      /^\/images\/[\w./-]+\.(png|webp|jpg|jpeg)$/i.test(data.image) && !data.image.includes('..'),
      422,
      'Use a local image path under /images/.',
    );
  if (b.id) {
    const [old] = await q(
      'SELECT * FROM moveon.operations WHERE section=$1 AND id=$2 FOR UPDATE',
      section,
      b.id,
    );
    revision(old, b);
    if (
      section === 'options' &&
      (old.data.name !== data.name || (old.data.group === 'category') !== (data.group === 'category'))
    ) {
      ensure(
        !(
          await q(
            'SELECT 1 FROM moveon.listings WHERE category=$1 OR $1=ANY(equipment) LIMIT 1',
            old.data.name,
          )
        ).length,
        409,
        'Deactivate this option instead. Existing vehicles still use it.',
      );
    }
    if (section === 'locations' && old.data.name !== data.name && !b.confirm) {
      const [affected] = await q(
        "SELECT (SELECT count(*) FROM moveon.listings WHERE city=$1) AS vehicles,(SELECT count(*) FROM moveon.operations WHERE section='bookings' AND data->>'city'=$1) AS bookings",
        old.data.name,
      );
      ensure(
        !Number(affected.vehicles) && !Number(affected.bookings),
        409,
        affected.vehicles + ' listings and ' + affected.bookings + ' bookings remain. Confirm to continue.',
      );
    }
    if (section === 'content') {
      ensure(old.status === 'draft', 409, 'Create another version to revise published content.');
      if (b.action === 'publish') {
        required(old.data.text);
        return save(q, old, 'published', {
          ...old.data,
          publishedBy: admin,
          publishedAt: new Date().toISOString(),
        });
      }
    }
    if (section === 'drafts') {
      ensure(old.status === 'draft', 409);
      data.answers = old.data.answers;
      if (b.action === 'archive') return save(q, old, 'archived', old.data);
    }
    return save(q, old, status, data);
  }
  return create(q, section, ref[section], status, data);
}
const target = (s) =>
  ({ listings: 'vehicles', rates: 'vehicles', fleet: 'vehicles', drafts: 'vehicles' })[s] || s;
const ist = (v) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date(v));
const flat = ({ data, ...rest }) => ({ ...data, ...rest });
async function bookings(q, finance) {
  const rows = await q(
    "SELECT o.*,c.reference AS customer_ref,w.full_name AS owner_name FROM moveon.operations o JOIN moveon.customers c ON o.customer_id=c.id JOIN moveon.owners w ON o.owner_id=w.id WHERE section='bookings' ORDER BY o.created_at DESC",
  );
  const entries = await q("SELECT * FROM moveon.operations WHERE section='finance'");
  const overdueListings = new Set(
    rows.filter((r) => r.status === 'active' && r.data.end < today()).map((r) => r.listing_id),
  );
  const confirmedListings = new Set(
    rows.filter((r) => r.status === 'confirmed').map((r) => r.listing_id),
  );
  return rows.map((r) => {
    const t = totals(
      r,
      entries.filter((e) => e.booking_id === r.id),
    );
    const conflict =
      (r.status === 'confirmed' && overdueListings.has(r.listing_id)) ||
      (r.status === 'active' && r.data.end < today() && confirmedListings.has(r.listing_id));
    const labels = [...t.labels, ...(conflict ? ['Overdue return affects next booking'] : [])];
    if (finance) return { ...flat(r), ...t, labels, overdueConflict: conflict };
    const {
      title,
      start,
      end,
      city,
      customer,
      assigned,
      period,
      agreement,
      category,
      handover,
      return: returned,
      dispute,
      days,
      rent,
      deposit,
    } = r.data;
    return {
      ...flat({
        ...r,
        data: {
          title,
          start,
          end,
          city,
          customer,
          assigned,
          period,
          agreement,
          category,
          handover,
          return: returned,
          dispute,
          days,
          rent,
          deposit,
          completed: r.data.completed,
          cancelled: r.data.cancelled,
        },
      }),
      overdueConflict: conflict,
      labels: labels.filter((l) => !l.includes('Payment') && !l.includes('Advance')),
    };
  });
}
const noticeTypes = {
  owners: () => 'owner_registration',
  listings: (e) => (e.status === 'submitted' ? 'listing_submitted' : 'listing_decision'),
  enquiries: (e) => (e.action === 'update' && (e.assigned || e.status === 'awaiting_owner_response') ? 'enquiry_assigned' : 'enquiry_created'),
  bookings: (e) => (/due|Overdue/.test(e.action) ? 'reminder_due' : 'booking_created'),
  finance: (e) =>
    e.action === 'Payout pending'
      ? 'payout_pending'
      : e.action === 'Deposit refund due'
        ? 'deposit_refund_due'
        : /due/.test(e.action)
          ? 'reminder_due'
          : 'payment_recorded',
};
function resolveMailConfig(config, event) {
  const rules =
    config.notificationRules && typeof config.notificationRules === 'object' ? config.notificationRules : {};
  const type = (noticeTypes[event.section] || (() => 'booking_created'))(event);
  const override = rules[type] || {};
  return {
    type,
    config: {
      ...config,
      recipients: override.recipients || config.recipients,
      template: override.template || config.template,
    },
  };
}
export async function generateReminders(q, configInput) {
  await q('SELECT pg_advisory_xact_lock(736)');
  const config = configInput || (await settings(q));
  let created = 0;
  for (const r of await bookings(q, true)) {
    const soon = add(today(), Number(config.reminderDays || 7));
    const reminders = [
      ...r.labels.filter((l) => l.includes('Overdue')),
      r.balance > 0 && r.dueDate && r.dueDate <= soon && 'Payment due',
      r.status === 'active' && r.end <= soon && 'Return due',
      r.status === 'confirmed' && r.start <= soon && 'Handover due',
      r.held && r.refundDue && r.refundDue <= today() && 'Deposit refund due',
      r.eligible && 'Payout pending',
    ];
    for (const action of reminders.filter(Boolean)) {
      const section = /Payment|Deposit|Payout/.test(action) ? 'finance' : 'bookings';
      const key = JSON.stringify([
        r.id,
        action,
        action.startsWith('Payment')
          ? r.dueDate
          : action.startsWith('Deposit')
            ? r.refundDue
            : action.startsWith('Handover')
              ? r.start
              : r.end,
      ]);
      if (
        (await q('INSERT INTO moveon.reminders VALUES($1) ON CONFLICT DO NOTHING RETURNING key', key)).length
      ) {
        await q(
          "INSERT INTO moveon.activity(admin,section,record,action) VALUES('system',$1,$2,$3)",
          section,
          r.id,
          action,
        );
        created++;
      }
    }
  }
  return created;
}
export async function runReminders(db) {
  return db.transaction(async (tx) =>
    generateReminders(async (sql, ...args) => (await tx.query(sql, args)).rows),
  );
}
async function notices(q, p, admin) {
  const config = await settings(q);
  await generateReminders(q, config);
  const events = await q(
    "SELECT a.id,a.section,a.record,a.action,a.created_at,log.attempt,log.failure,log.message,a.after_value->>'reference' AS reference,a.after_value->>'status' AS status,a.after_value->>'assigned' AS assigned,s.event IS NOT NULL AS read FROM moveon.activity a LEFT JOIN LATERAL(SELECT attempt,failure,message FROM moveon.delivery_log WHERE event=a.id ORDER BY attempt DESC LIMIT 1) log ON true LEFT JOIN moveon.seen s ON s.event=a.id AND s.admin=$1 WHERE a.section IN ('owners','listings','enquiries','bookings','finance') AND a.action NOT IN ('Export CSV','Viewed document','Viewed private file') ORDER BY a.id DESC",
    admin,
  );
  for (const event of events) {
    const resolved = resolveMailConfig(config, event);
    event.type = resolved.type;
    if (!event.attempt) {
      const { attempt, message, failure } = await recordMail(q, resolved.config, event);
      Object.assign(event, { attempt, message, failure });
    }
  }
  return events
    .filter((e) => p.includes(target(e.section)))
    .map((e) => ({
      ...e,
      section: e.section === 'finance' && !e.reference ? 'bookings' : target(e.section),
      delivery: 'Local email · Not sent',
    }));
}

async function records(q, section, p, admin) {
  switch (section) {
    case 'activity':
      return q('SELECT * FROM moveon.activity ORDER BY id DESC');
    case 'notifications':
      return notices(q, p, admin);
    case 'staff':
      return q('SELECT id,active,super,permissions,revision,created_at FROM moveon.staff');
    case 'owners':
      return q(
        'SELECT o.*,(SELECT count(*) FROM moveon.listings WHERE owner_id=o.id) AS vehicles FROM moveon.owners o ORDER BY created_at DESC',
      );
    case 'customers':
      return q('SELECT * FROM moveon.customers ORDER BY created_at DESC');
    case 'enquiries':
      return (
        await q(
          'SELECT e.*,l.owner_id,w.full_name AS owner_name,w.mobile AS owner_mobile,w.whatsapp AS owner_whatsapp,w.email AS owner_email FROM moveon.enquiries e LEFT JOIN moveon.listings l ON e.listing_id=l.id LEFT JOIN moveon.owners w ON l.owner_id=w.id ORDER BY e.created_at DESC',
        )
      ).map(({ details, digest: _digest, request_key: _request, ...e }) => ({
        ...details,
        ...e,
        duration:
          details?.start && details?.end
            ? 1 + Math.round((Date.parse(details.end) - Date.parse(details.start)) / 86400000) + ' day(s)'
            : undefined,
      }));
    case 'fleet':
      return q(
        "SELECT l.id,l.reference,l.status,l.revision,l.city,l.title,l.category,l.owner_id,l.submitted_at,l.submitted_at AS created_at,l.updated_at,l.featured,l.review_required,w.full_name,(SELECT round(extract(epoch from (min(changed_at)-l.submitted_at))/3600,2) FROM moveon.status_history WHERE listing_id=l.id AND new_status='approved') AS approval_hours,(SELECT f.id FROM moveon.files f JOIN moveon.upload_sessions s ON f.session_id=s.id WHERE s.listing_id=l.id AND f.superseded_at IS NULL AND f.cover LIMIT 1) AS photo,CASE WHEN l.status IN ('published','inactive') THEN 'approved' ELSE l.status::text END AS approval,CASE WHEN l.status='published' THEN 'published' ELSE 'unpublished' END AS publication, NOT EXISTS(SELECT FROM moveon.reserved_days WHERE listing_id=l.id AND day=(now() AT TIME ZONE 'Asia/Kolkata')::date AND (expires IS NULL OR expires>now())) AS available,(SELECT jsonb_object_agg(period,customer_paise) FROM moveon.rates WHERE listing_id=l.id) AS prices FROM moveon.listings l JOIN moveon.owners w ON w.id=l.owner_id ORDER BY l.submitted_at DESC",
      );
    case 'bookings':
      return bookings(q, p.includes('finance'));
    case 'calendar': {
      const blocks = (
        await q(
          "SELECT * FROM moveon.operations WHERE section='calendar' AND status<>'released' AND (data->>'expires' IS NULL OR (data->>'expires')::timestamptz>now())",
        )
      ).map(flat);
      const rentals = await q(
        "SELECT id,reference,status,listing_id,owner_id,data->>'title' title,data->>'city' city,data->>'category' category,data->>'start' AS start,data->>'end' AS end_date FROM moveon.operations WHERE status IN ('confirmed','active') AND section='bookings'",
      );
      const tentative = await q(
        "SELECT e.id,e.reference,'tentative' status,e.listing_id,l.owner_id,l.city,l.category,l.title,e.details->>'start' AS start,e.details->>'end' AS end_date FROM moveon.enquiries e JOIN moveon.listings l ON l.id=e.listing_id WHERE e.status NOT IN ('closed','cancelled','converted')",
      );
      return [
        ...blocks,
        ...rentals.concat(tentative).map((e) => ({
          ...e,
          end: e.status === 'active' && e.end_date < today() ? '9999-12-31' : e.end_date,
        })),
      ];
    }
    default:
      return (
        await q('SELECT * FROM moveon.operations WHERE section=$1 ORDER BY created_at DESC', section)
      )
        .map(flat)
        .sort((a, b) =>
          section === 'options'
            ? Number(a.position || 0) - Number(b.position || 0) || String(a.name).localeCompare(String(b.name))
            : 0,
        );
  }
}
function filtered(rows, f, section = '') {
  const range = (d, a, b) => (!a || d >= a) && (!b || d <= b);
  const match = rows.filter((r) => {
    if (section === 'fleet' && !f.status && !f.id && !f.export && r.status === 'archived') return false;
    if (f.upcoming === '1' && !(r.start > today())) return false;
    if (f.overdue === '1' && !(r.status === 'active' && r.end < today())) return false;
    if (
      f.affected === '1' &&
      !(
        r.status === 'confirmed' &&
        rows.some((o) => o.listing_id === r.listing_id && o.status === 'active' && o.end < today())
      )
    )
      return false;
    if (f.approved === '1' && r.approval_hours == null) return false;
    if (f.excludeKind && f.excludeKind.split(',').includes(String(r.kind))) return false;
    if (f.unreversed === '1' && rows.some((e) => e.kind === 'reversal' && e.original === r.id)) return false;
    if (f.horizon && f._horizonEnd) {
      const targetDay = f.horizon === 'handover' ? r.start : r.end;
      const expectedStatus = f.horizon === 'handover' ? 'confirmed' : 'active';
      if (r.status !== expectedStatus || targetDay < today() || targetDay > f._horizonEnd) return false;
    }
    if (f.financeFlag) {
      if (f.financeFlag === 'refundDue') {
        if (!(r.held && r.refundDue && r.refundDue <= today())) return false;
      } else if (!r[f.financeFlag]) return false;
    }
    if (
      f.group &&
      !(
        [
          ['deposit', 'deduction', 'deposit_refund'],
          ['commission', 'owner_adjustment'],
          ['payout'],
          ['charge', 'refund', 'discount', 'additional', 'reversal'],
        ][Number(f.group)] || []
      ).includes(r.kind)
    )
      return false;
    if (f.search && !JSON.stringify(r).toLowerCase().includes(f.search.toLowerCase())) return false;
    for (const k of [
      'id',
      'booking_id',
      'customer_id',
      'listing_id',
      'owner_id',
      'account',
      'city',
      'category',
      'period',
      'source',
      'kind',
      'admin',
      'status',
      'action',
      'record',
      'assigned',
    ])
      if (f[k]) {
        if (k === 'customer_id' && Array.isArray(f._linkedCustomers)) {
          if (!f._linkedCustomers.includes(String(r[k]))) return false;
        } else if (!f[k].split(',').includes(String(r[k]))) return false;
      }
    const d =
      f.dateField === 'completed'
        ? r.completed
        : f.dateField === 'cancelled'
          ? r.cancelled
          : r.date || (r.source ? ist(r.created_at) : r.start) || (r.created_at && ist(r.created_at));
    if (!range(d, f.from, f.to) || !range(r.start, f.requestedFrom, f.requestedTo)) return false;
    if (f.window && (r.end < f.window || r.start > f.until)) return false;
    if (f.featured && !r.featured) return false;
    if (f.maxPrice && !Object.values(r.prices || {}).some((v) => v && v <= 100 * Number(f.maxPrice)))
      return false;
    return true;
  });
  return f.sort === 'oldest' ? match.reverse() : match;
}
async function reports(q, p, f) {
  const metrics = [];
  const kpis = [];
  const baseFilters = (snapshot, extra = {}) => {
    const out = {};
    if (f.city) out.city = f.city;
    if (!snapshot && f.from) out.from = f.from;
    if (!snapshot && f.to) out.to = f.to;
    return { ...out, ...extra };
  };
  const by = (label, rows, value = '', when = '', target = null, snapshot = false) => {
    const scope = snapshot ? (f.city ? { city: f.city } : {}) : f;
    const data = filtered(
      rows.map((r) => ({ ...r, date: when ? r[when] : r.date })),
      scope,
    );
    metrics.push({
      label,
      value,
      total: value ? data.reduce((n, r) => n + r[value], 0) : data.length,
      rows: data,
      ...(target ? { target } : {}),
    });
    return data;
  };
  const groups = (label, rows, keys, value = '') => {
    if (!keys.includes(f.groupBy)) return;
    const buckets = new Map();
    for (const r of rows) {
      const k = String(r[f.groupBy] || 'Unspecified');
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(r);
    }
    for (const [k, items] of buckets) by(label + ' · ' + k, items, value);
  };
  const financial = p.includes('finance');
  if (p.includes('enquiries')) {
    const rows = await records(q, 'enquiries', p);
    const allEnq = by('Enquiries', rows, '', '', { section: 'enquiries', filters: baseFilters(false) });
    by(
      'New enquiries',
      rows.filter((r) => r.status === 'new'),
      '',
      '',
      { section: 'enquiries', filters: baseFilters(false, { status: 'new' }) },
    );
    by(
      'Awaiting owner response',
      rows.filter((r) => r.status === 'awaiting_owner_response'),
      '',
      '',
      { section: 'enquiries', filters: baseFilters(false, { status: 'awaiting_owner_response' }) },
    );
    groups('Enquiries', rows, ['source', 'city', 'status']);
    const convertedEnq = by(
      'Converted enquiries',
      rows.filter((e) => e.status === 'converted'),
      '',
      '',
      { section: 'enquiries', filters: baseFilters(false, { status: 'converted' }) },
    );
    kpis.push({
      label: 'Enquiry conversion rate',
      value: '%',
      total: allEnq.length ? Math.round((convertedEnq.length / allEnq.length) * 1000) / 10 : 0,
      target: { section: 'enquiries', filters: baseFilters(false, { status: 'converted' }) },
    });
  }
  for (const key of ['owners', 'customers'])
    if (p.includes(key)) {
      const people = await records(q, key, p);
      if (key === 'owners')
        by('Owner registrations', people, '', '', { section: 'owners', filters: baseFilters(false) });
      by(
        'Total ' + key,
        people.filter((r) => r.account !== 'inactive').map((r) => ({ ...r, section: key })),
        '',
        '',
        { section: key, filters: baseFilters(true, { account: 'active,restricted' }) },
        true,
      );
    }
  if (p.includes('vehicles')) {
    const fleet = await records(q, 'fleet', p);
    by(
      'Total vehicles',
      fleet.filter((r) => r.status !== 'archived'),
      '',
      '',
      { section: 'fleet', filters: baseFilters(true) },
      true,
    );
    by(
      'Published vehicles',
      fleet.filter((r) => r.status === 'published'),
      '',
      '',
      { section: 'fleet', filters: baseFilters(true, { status: 'published' }) },
      true,
    );
    by(
      'Pending approvals',
      fleet.filter((r) => ['submitted', 'under_review'].includes(r.status)),
      '',
      '',
      { section: 'fleet', filters: baseFilters(true, { status: 'submitted,under_review' }) },
      true,
    );
    by(
      'Needing correction',
      fleet.filter((r) => r.status === 'more_info_required'),
      '',
      '',
      { section: 'fleet', filters: baseFilters(true, { status: 'more_info_required' }) },
      true,
    );
    groups('Vehicles', fleet, ['category', 'city', 'status']);
    const approvedRows = by(
      'Approved vehicles',
      fleet.filter((r) => r.approval_hours != null),
      '',
      '',
      { section: 'fleet', filters: baseFilters(false, { approved: '1' }) },
    );
    kpis.push({
      label: 'Average approval time',
      value: 'hours',
      total: approvedRows.length
        ? Math.round(
            (approvedRows.reduce((s, r) => s + Number(r.approval_hours || 0), 0) / approvedRows.length) * 10,
          ) / 10
        : 0,
      target: { section: 'fleet', filters: baseFilters(false, { approved: '1' }) },
    });
  }
  if (p.includes('bookings') || financial) {
    const rows = await bookings(q, financial);
    const done = rows.filter((r) => r.status === 'completed');
    if (p.includes('bookings')) {
      by('Bookings', rows, '', '', { section: 'bookings', filters: baseFilters(false) });
      by(
        'Confirmed bookings',
        rows.filter((r) => r.status === 'confirmed' && r.start > today()),
        '',
        '',
        { section: 'bookings', filters: baseFilters(true, { status: 'confirmed', upcoming: '1' }) },
        true,
      );
      groups('Bookings', rows, ['start', 'city', 'title', 'period', 'status']);
      groups(
        'Days',
        rows.filter((r) => ['confirmed', 'active', 'completed'].includes(r.status)),
        ['title'],
        'days',
      );
      by('Completed', done, '', 'completed', {
        section: 'bookings',
        filters: baseFilters(false, { status: 'completed', dateField: 'completed' }),
      });
      by(
        'Cancelled',
        rows.filter((r) => r.status === 'cancelled'),
        '',
        'cancelled',
        { section: 'bookings', filters: baseFilters(false, { status: 'cancelled', dateField: 'cancelled' }) },
      );
      const horizon = add(today(), Number((await settings(q)).reminderDays || 7));
      const upcoming = (day) => day >= today() && day <= horizon;
      by(
        'Upcoming handovers',
        rows.filter((r) => r.status === 'confirmed' && upcoming(r.start)),
        '',
        '',
        { section: 'bookings', filters: baseFilters(true, { horizon: 'handover' }) },
        true,
      );
      by(
        'Upcoming returns',
        rows.filter((r) => r.status === 'active' && upcoming(r.end)),
        '',
        '',
        { section: 'bookings', filters: baseFilters(true, { horizon: 'return' }) },
        true,
      );
      by(
        'Active rentals',
        rows.filter((r) => r.status === 'active'),
        '',
        '',
        { section: 'bookings', filters: baseFilters(true, { status: 'active' }) },
        true,
      );
      by(
        'Overdue returns',
        rows.filter((r) => r.status === 'active' && r.end < today()),
        '',
        '',
        { section: 'bookings', filters: baseFilters(true, { status: 'active', overdue: '1' }) },
        true,
      );
      by(
        'Affected bookings',
        rows.filter(
          (r) =>
            r.status === 'confirmed' &&
            rows.some((o) => o.listing_id === r.listing_id && o.status === 'active' && o.end < today()),
        ),
        '',
        '',
        { section: 'bookings', filters: baseFilters(true, { status: 'confirmed', affected: '1' }) },
        true,
      );
      by(
        'Booked days',
        rows.filter((r) => ['active', 'confirmed', 'completed'].includes(r.status)),
        'days',
        '',
        { section: 'bookings', filters: baseFilters(false, { status: 'confirmed,active,completed' }) },
      );
    }
    if (financial) {
      by(
        'Rental value',
        rows.filter((r) => ['confirmed', 'active', 'completed'].includes(r.status)),
        'rent',
        'start',
        { section: 'bookings', filters: baseFilters(false, { status: 'confirmed,active,completed' }) },
      );
      by('Commission earned', done, 'commission', 'completed', {
        section: 'bookings',
        filters: baseFilters(false, { status: 'completed', dateField: 'completed' }),
      });
      groups(
        'Earned commission',
        done.map((r) => ({ ...r, date: r.completed })),
        ['owner_name', 'city', 'title'],
        'commission',
      );
      by('Other service revenue', done, 'serviceRevenue', 'completed', {
        section: 'bookings',
        filters: baseFilters(false, { status: 'completed', dateField: 'completed' }),
      });
      for (const [label, k] of [
        ['Unpaid balances', 'balance'],
        ['Deposits held', 'held'],
        ['Owner payable', 'payable'],
        ['Due from owners', 'ownerReceivable'],
      ])
        by(
          label,
          rows.filter((r) => r[k] > 0),
          k,
          '',
          { section: 'bookings', filters: baseFilters(true, { financeFlag: k }) },
          true,
        );
      by(
        'Deposit refunds due',
        rows.filter((r) => r.held && r.refundDue && r.refundDue <= today()),
        'held',
        '',
        { section: 'bookings', filters: baseFilters(true, { financeFlag: 'refundDue' }) },
        true,
      );
      by(
        'Pending payouts',
        rows.filter((r) => r.eligible),
        'payable',
        '',
        { section: 'bookings', filters: baseFilters(true, { financeFlag: 'eligible' }) },
        true,
      );
      const entries = await records(q, 'finance', p);
      const valid = entries.filter((r) => !entries.some((e) => e.kind === 'reversal' && e.original === r.id));
      by(
        'Pending payout records',
        entries.filter((e) => e.kind === 'payout' && ['pending', 'processing', 'on_hold'].includes(e.status)),
        'amount',
        '',
        { section: 'finance', filters: baseFilters(true, { kind: 'payout', status: 'pending,processing,on_hold' }) },
        true,
      );
      by(
        'Payments collected',
        valid.filter((r) => r.status === 'received' && r.kind !== 'deposit'),
        'amount',
        '',
        { section: 'finance', filters: baseFilters(false, { status: 'received', excludeKind: 'deposit', unreversed: '1' }) },
      );
      by(
        'Refunds',
        entries.filter((r) => r.status === 'refunded'),
        'amount',
        '',
        { section: 'finance', filters: baseFilters(false, { status: 'refunded' }) },
      );
      by(
        'Payouts',
        entries.filter((r) => r.status === 'paid'),
        'amount',
        '',
        { section: 'finance', filters: baseFilters(false, { status: 'paid' }) },
      );
      by(
        'Adjustments',
        entries.filter((r) => r.status === 'posted'),
        'amount',
        '',
        { section: 'finance', filters: baseFilters(false, { status: 'posted' }) },
      );
    }
  }
  metrics.kpis = kpis;
  return metrics;
}
export async function operations(db, auth, user, section, b, f, res) {
  return db.transaction(async (tx) => {
    const q = async (sql, ...args) => (await tx.query(sql, args)).rows;
    const { admin } = user;
    const p = await rights(q, admin);
    if (section === 'access') return p;
    if (section === 'proof' || section === 'view') {
      const id = section === 'proof' ? b?.id : auth.resolve(user, f.key);
      const [e] = await q(
        'SELECT e.*,o.section FROM moveon.evidence e JOIN moveon.operations o ON o.id=e.operation WHERE e.id=$1',
        id,
      );
      ensure(e, 404);
      allowed(p, e.section);
      allowed(p, 'documents');
      if (section === 'proof') return { url: '/api/admin/ops/view?key=' + auth.grant(user, id) };
      await q(
        "INSERT INTO moveon.activity(admin,section,record,action) VALUES($1,'evidence',$2,'Viewed private file')",
        admin,
        id,
      );
      res.setHeader('Content-Type', e.mime);
      res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'");
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return Buffer.from(e.bytes);
    }
    if (section !== 'staff' || !p.includes('manageStaff')) allowed(p, target(section));
    if (section === 'finance' && b) allowed(p, 'recordFinance');
    if (section === 'drafts') for (const k of ['finance', 'owners', 'documents']) allowed(p, k);
    if (b) {
      ensure(isUuid(b.key), 422, 'Retry with a valid key.');
      await q('SELECT pg_advisory_xact_lock(735,hashtext($1))', b.key);
      const [prior] = await q('SELECT result FROM moveon.commands WHERE id=$1 AND admin=$2', b.key, admin);
      if (prior) return prior.result;
      await context(q, admin, b);
      const { id, code } = await mutate(q, section, b, p, admin);
      await q('INSERT INTO moveon.commands VALUES($1,$2,$3)', b.key, admin, JSON.stringify({ id }));
      return { id, code };
    }
    let rows, metrics, kpis, recent, calendar;
    if (section === 'dashboard' || (section === 'finance' && f.report)) {
      const all = await reports(q, p, f);
      recent = all
        .filter((m) => ['Enquiries', 'Bookings'].includes(m.label))
        .flatMap((m) => m.rows.slice(0, 3));
      metrics = all.map(({ rows: _rows, ...m }) => m);
      kpis = all.kpis;
      rows = all.find((m) => m.label === f.metric)?.rows || [];
    } else {
      const filterState = { ...f };
      if (f.horizon) filterState._horizonEnd = add(today(), Number((await settings(q)).reminderDays || 7));
      if (f.customer_id && ['bookings', 'enquiries'].includes(section)) {
        const [targetCus] = await q('SELECT id,linked_to FROM moveon.customers WHERE id=$1', f.customer_id);
        const rootId = targetCus?.linked_to || f.customer_id;
        const cluster = await q('SELECT id FROM moveon.customers WHERE id=$1 OR linked_to=$1', rootId);
        filterState._linkedCustomers = cluster.map((c) => c.id);
      }
      rows = filtered(await records(q, section, p, admin), filterState, section);
    }
    if (f.export) {
      allowed(p, 'export');
      await q(
        "INSERT INTO moveon.activity(admin,section,action,reason) VALUES($1,$2,'Export CSV',$3)",
        admin,
        section,
        JSON.stringify(f),
      );
      return { rows };
    }
    if (section === 'calendar' && !f.id) calendar = rows;
    const count = rows.length;
    const start = Math.max(0, Number(f.page || 0)) * 15;
    rows = rows.slice(start, start + 15);
    const choices = {};
    if (
      [
        'calendar',
        'bookings',
        'enquiries',
        'owners',
        'customers',
        'fleet',
        'drafts',
        'dashboard',
        'finance',
      ].includes(section)
    ) {
      choices.city = await q(
        "SELECT city AS id,city AS label FROM (SELECT city FROM moveon.listings UNION SELECT city FROM moveon.owners UNION SELECT city FROM moveon.customers UNION SELECT data->>'name' FROM moveon.operations WHERE section='locations' AND status='active' UNION SELECT 'Chennai') cities WHERE city IS NOT NULL ORDER BY city",
      );
      choices.category = await q(
        "SELECT data->>'name' AS id,COALESCE(NULLIF(data->>'label',''),initcap(replace(data->>'name','_',' '))) AS label FROM moveon.operations WHERE section='options' AND data->>'group'='category' AND status='active' ORDER BY COALESCE(NULLIF(data->>'position',''),'0')::int, id",
      );
    }
    if (['bookings', 'calendar', 'enquiries', 'drafts', 'finance'].includes(section)) {
      choices.listing_id = await q(
        "SELECT id,reference||' · '||title||' · '||city AS label FROM moveon.listings WHERE status='published'",
      );
      if (['bookings', 'enquiries'].includes(section))
        choices.assigned = await q('SELECT id,id label FROM moveon.staff WHERE active');
      if (section === 'bookings' && p.includes('customers'))
        choices.customer_id = await q(
          "SELECT id,reference||' · '||name||' · '||account AS label FROM moveon.customers",
        );
    }
    if (f.id && rows.length) {
      const r = rows[0];

      if (section === 'owners' || section === 'customers') {
        r.contactHistory = await q(
          "SELECT admin,created_at,reason,after_value->>'notes' AS notes FROM moveon.activity WHERE section=$1 AND record=$2 ORDER BY id DESC",
          section,
          r.id,
        );
      }
      if (section === 'owners' && p.includes('finance')) {
        const list = (await bookings(q, true)).filter((b) => b.owner_id === r.id && b.status === 'completed');
        r.owner = list.reduce((n, b) => n + b.owner, 0);
        r.commission = list.reduce((n, b) => n + b.commission, 0);
        r.payout = list.reduce((n, b) => n + b.payout, 0);
      }
      if (section === 'enquiries')
        r.history = await q(
          'SELECT admin_id,status,note,created_at FROM moveon.enquiry_history WHERE enquiry_id=$1 ORDER BY id DESC',
          r.id,
        );
      if (['owners', 'customers'].includes(section)) {
        const duplicates = await q(
          section === 'owners'
            ? 'SELECT id,reference,full_name AS label FROM moveon.owners WHERE id<>$1 AND (mobile=$2 OR lower(email)=lower($3))'
            : 'SELECT id,reference,name AS label FROM moveon.customers WHERE id<>$1 AND (phone=$2 OR lower(email)=lower($3))',
          r.id,
          r.phone || r.mobile,
          r.email,
        );
        r.possible_matches = duplicates;
        choices.linked_to = duplicates;
      }
      if (['bookings', 'finance'].includes(section) && p.includes('documents'))
        r.files = await q('SELECT id,purpose,created_at FROM moveon.evidence WHERE operation=$1', r.id);
      if (section === 'finance' && r.booking_id) {
        const [parent] = await q('SELECT revision FROM moveon.operations WHERE id=$1', r.booking_id);
        r.bookingRevision = parent.revision;
      }
      if (section === 'bookings' && p.includes('finance')) {
        r.entries = (
          await q('SELECT * FROM moveon.operations WHERE booking_id=$1 ORDER BY created_at DESC', r.id)
        ).map(flat);
        choices.original = r.entries
          .filter((e) => e.status === 'received')
          .map((e) => ({ id: e.id, label: e.reference + ' · ' + e.kind + ' · ₹' + e.amount / 100 }));
      }
    }
    const fileMB = Number((await settings(q)).fileMB || 10);
    return { count, rows, metrics, kpis, choices, recent, calendar, fileMB };
  });
}
