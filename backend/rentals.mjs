import { ensure } from './errors.mjs';
import { today } from '../shared/enquiries.ts';
import { uploads } from '../shared/listingValidation.ts';
import { inspectFile } from './verify-file.mjs';

export const required = (v) => {
  ensure(typeof v === 'string' && v.trim() && v.length <= 3000, 422, 'Complete the required fields.');
  return v.trim();
};
export function date(v) {
  ensure(
    /^\d{4}-\d\d-\d\d$/.test(v) &&
      Number.isFinite(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v,
    422,
    'Check the dates.',
  );
  return v;
}
export const add = (d, n) => new Date(Date.parse(d) + 86400000 * n).toISOString().slice(0, 10);
export function amount(v) {
  ensure(
    /^\d{1,9}(\.\d{1,2})?$/.test(String(v)),
    422,
    'Enter an amount in rupees with up to two decimal places.',
  );
  return Math.round(Number(v) * 100);
}
export function revision(row, b) {
  ensure(row, 404);
  ensure(row.revision === b.revision, 409, 'This record was already changed. Reload before continuing.');
}
export async function create(q, section, prefix, status, data, links = {}) {
  return (
    await q(
      'INSERT INTO moveon.operations(section,reference,status,data,listing_id,owner_id,customer_id,enquiry_id,booking_id) VALUES($1,moveon.ref($2),$3,$4,$5,$6,$7,$8,$9) RETURNING *',
      section,
      prefix,
      status,
      JSON.stringify(data),
      links.listing_id ?? null,
      links.owner_id ?? null,
      links.customer_id ?? null,
      links.enquiry_id ?? null,
      links.booking_id ?? null,
    )
  )[0];
}
export async function save(q, row, status, data) {
  return (
    await q(
      'UPDATE moveon.operations SET revision=revision+1,status=$2,data=$3 WHERE id=$1 RETURNING *',
      row.id,
      status,
      JSON.stringify(data),
    )
  )[0];
}
export function totals(row, entries) {
  const d = row.data;
  const reversed = new Set(entries.filter((e) => e.data.kind === 'reversal').map((e) => e.data.original));
  const valid = entries.filter(
    (e) => !reversed.has(e.id) && ['received', 'refunded', 'paid', 'posted'].includes(e.status),
  );
  const sum = (...kinds) => valid.reduce((n, e) => n + (kinds.includes(e.data.kind) ? e.data.amount : 0), 0);
  const rent = row.status === 'cancelled' ? d.fee : d.rent;
  const collected = sum('advance', 'balance', 'additional');
  const paid = collected - sum('refund'),
    held = sum('deposit') - sum('deduction', 'deposit_refund');
  // Older entries may contain a name but no role. Never guess who holds that money.
  const collectorReview = valid.some(
    ({ data: e }) =>
      ['advance', 'balance', 'additional', 'refund'].includes(e.kind) &&
      !['owner', 'moveon'].includes(
        e.collector ?? (e.kind === 'refund' ? e.payer : e.recipient)?.trim().toLowerCase(),
      ),
  );
  let agreedOwner = row.status === 'cancelled' ? d.ownerFee : d.owner;
  let ownerExtras = 0,
    fee = 0,
    charges = 0,
    direct = 0;
  for (const { data: e } of valid) {
    const payer = e.payer?.trim().toLowerCase();
    if (
      ['advance', 'balance', 'additional'].includes(e.kind) &&
      (e.collector ?? e.recipient?.trim().toLowerCase()) === 'owner'
    )
      direct += e.amount;
    if (e.kind === 'refund' && (e.collector ?? payer) === 'owner') direct -= e.amount;
    if (e.kind === 'discount') agreedOwner -= e.ownerShare;
    if (e.kind === 'commission') agreedOwner -= e.amount;
    if (e.kind === 'owner_adjustment') agreedOwner += e.amount;
    if (e.kind === 'charge') {
      if (payer === 'owner') ownerExtras -= e.amount;
      else if (!['moveon', 'third party'].includes(payer)) charges += e.amount;
    }
    if (e.kind === 'charge' || e.kind === 'deduction') {
      if (e.beneficiary === 'owner') ownerExtras += e.amount;
      if (e.beneficiary === 'moveon') fee += e.amount;
    }
  }
  const discount = sum('discount');
  const tax = row.status === 'cancelled' ? 0 : d.tax;
  const due = rent + charges + tax - discount;
  const owner = agreedOwner + ownerExtras;
  const commission = rent - discount - agreedOwner;
  const payout = sum('payout', 'cancellation_settlement');
  const balance = due - paid;
  const netOwner = owner - payout - direct + sum('owner_remittance');
  const payable = Math.max(0, netOwner);
  const ownerReceivable = Math.max(0, -netOwner);
  const depositDue = row.status === 'cancelled' ? 0 : Math.max(0, d.deposit - sum('deposit'));
  return {
    rent,
    owner,
    commission,
    charges,
    discount,
    tax,
    due,
    collected,
    paid,
    balance,
    held,
    depositDue,
    depositCollected: sum('deposit'),
    depositRefunded: sum('deposit_refund'),
    deductions: sum('deduction'),
    refunds: sum('refund'),
    payout,
    payable,
    ownerReceivable,
    collectorReview,
    serviceRevenue: fee,
    payment: balance > 0 ? (paid ? 'partial' : 'pending') : balance < 0 ? 'refund due' : 'paid',
    depositStatus: held
      ? sum('deposit_refund')
        ? 'partially refunded'
        : 'held'
      : sum('deduction')
        ? 'adjusted'
        : sum('deposit_refund')
          ? 'refunded'
          : depositDue
            ? 'due'
            : 'none',
    eligible: !collectorReview && row.status === 'completed' && !balance && !d.dispute && payable > 0,
    labels: [
      paid < d.advance && balance > 0 ? 'Advance Pending' : '',
      row.status === 'confirmed' && d.start <= today() ? 'Handover Pending' : '',
      row.status === 'active' && d.end <= today() ? (d.end === today() ? 'Return Due' : 'Overdue') : '',
      balance > 0 && d.dueDate && d.dueDate < today() ? 'Payment Overdue' : '',
      d.dispute ? 'Disputed' : '',
    ].filter(Boolean),
  };
}
export async function safeRemoval(q, id, documents) {
  const bookings = await q("SELECT * FROM moveon.operations WHERE section='bookings' AND listing_id=$1", id);
  for (const r of bookings) {
    ensure(!['confirmed', 'active'].includes(r.status), 409, 'There is an open rental.');
    if (documents) {
      const t = totals(r, await q('SELECT * FROM moveon.operations WHERE booking_id=$1', r.id));
      ensure(
        ['completed', 'cancelled'].includes(r.status) &&
          !r.data.dispute &&
          !(
            await q(
              "SELECT 1 FROM moveon.operations WHERE booking_id=$1 AND data->>'kind'='payout' AND status IN ('pending','processing','on_hold')",
              r.id,
            )
          ).length &&
          !t.held &&
          !t.payable &&
          !t.ownerReceivable &&
          !t.collectorReview &&
          !t.balance,
        409,
        'Resolve open bookings, disputes and balances first.',
      );
    }
  }
}
async function reserve(q, r, expires = null) {
  const { start, end } = r.data;
  await q('SELECT id FROM moveon.listings WHERE id=$1 FOR NO KEY UPDATE', r.listing_id);
  await q('DELETE FROM moveon.reserved_days WHERE operation=$1 OR expires<=now()', r.id);
  const [conflict] = await q(
    "SELECT reference FROM moveon.operations o WHERE listing_id=$1 AND id<>$2 AND ((status='active' AND data->>'end'<$3) OR EXISTS(SELECT 1 FROM moveon.reserved_days WHERE operation=o.id AND day BETWEEN $4 AND $5)) LIMIT 1",
    r.listing_id,
    r.id,
    today(),
    start,
    end,
  );
  ensure(!conflict, 409, 'Unavailable. Check ' + conflict?.reference);
  await q(
    'INSERT INTO moveon.reserved_days SELECT $1,$2::date+i,$4,$5 FROM generate_series(0,$3::date-$2::date) i',
    r.listing_id,
    start,
    end,
    r.id,
    expires,
  );
}
async function evidence(q, r, b, admin, maxBytes = uploads.maxBytes) {
  if (!b.file) return;
  ensure(typeof b.file === 'string', 422);
  const bytes = Buffer.from(b.file, 'base64');
  ensure(bytes.length <= maxBytes, 413, 'The file exceeds the upload limit.');
  const photo = ['handover', 'return', 'condition'].includes(b.action);
  const clean = await inspectFile(
    { kind: photo ? 'photos' : 'documents', mime: b.mime, bytes: bytes.length },
    bytes,
  );
  await q(
    'INSERT INTO moveon.evidence(operation,purpose,admin,mime,bytes) VALUES($1,$2,$3,$4,$5)',
    r.id,
    b.action || 'proof',
    admin,
    photo ? 'image/jpeg' : b.mime,
    clean,
  );
}
function dates(b) {
  const start = date(b.start),
    end = date(b.end);
  const days = 1 + (Date.parse(end) - Date.parse(start)) / 86400000;
  ensure(days >= 1 && days <= 3660, 422, 'Check rental dates.');
  return { start, end, days };
}
export async function rental(q, b, admin, config, finance) {
  const action = b.action;
  if (action === 'block') {
    const [l] = await q('SELECT * FROM moveon.listings WHERE id=$1', b.listing_id);
    ensure(l && ['maintenance', 'inspection', 'owner', 'hold'].includes(b.kind), 422);
    const expiry =
      b.kind === 'hold'
        ? b.expires
          ? Date.parse(b.expires + '+05:30')
          : Date.now() + Number(config.holdMinutes || 1440) * 60000
        : null;
    ensure(expiry === null || expiry > Date.now(), 422, 'Enter a future hold expiry.');
    const r = await create(
      q,
      'calendar',
      'BLK',
      b.kind,
      {
        ...dates(b),
        title: l.title,
        city: l.city,
        category: l.category,
        reason: required(b.reason),
        expires: expiry ? new Date(expiry).toISOString() : null,
      },
      l.id && { listing_id: l.id, owner_id: l.owner_id },
    );
    await reserve(q, r, r.data.expires);
    return r;
  }
  if (action === 'create') {
    let source;
    if (b.enquiry_id) {
      [source] = await q('SELECT * FROM moveon.enquiries WHERE id=$1 FOR UPDATE', b.enquiry_id);
      ensure(source, 404);
      b = {
        ...b,
        listing_id: b.listing_id || source.listing_id,
        period: b.period || source.details.period,
        start: b.start || source.details.start,
        end: b.end || source.details.end,
      };
    }
    const [l] = await q("SELECT * FROM moveon.listings WHERE id=$1 AND status='published'", b.listing_id);
    ensure(l, 422, 'Select a published vehicle.');
    let customer = b.customer_id;
    if (b.enquiry_id) {
      const e = source;
      revision(e, b);
      ensure(
        !['converted', 'cancelled', 'closed'].includes(e.status) && (!e.listing_id || e.listing_id === l.id),
        409,
        'Check the enquiry and vehicle.',
      );
      customer = e.customer_id;
      await q("UPDATE moveon.enquiries SET status='converted',revision=revision+1 WHERE id=$1", e.id);
    }
    if (!customer) {
      ensure(/^\+[1-9]\d{7,14}$/.test(b.phone), 422, 'Include the country code.');
      customer = (
        await q(
          'INSERT INTO moveon.customers(name,phone,city) VALUES($1,$2,$3) RETURNING id',
          required(b.name),
          b.phone,
          l.city,
        )
      )[0].id;
    }
    const [c] = await q('SELECT * FROM moveon.customers WHERE id=$1', customer);
    ensure(c && c.account !== 'inactive', 422, 'Check customer status.');
    ensure(c.account !== 'restricted' || b.confirm, 409, 'Restricted customer. Confirm before continuing.');
    if (b.assigned)
      ensure(
        (await q('SELECT 1 FROM moveon.staff WHERE id=$1 AND active', b.assigned)).length,
        422,
        'Select an active admin.',
      );
    ensure(['daily', 'weekly', 'monthly', 'event'].includes(b.period), 422, 'Select the rental type.');
    const initialStatus = b.status === 'awaiting_confirmation' ? 'awaiting_confirmation' : 'draft';
    const initialAgreement = b.agreement === 'not_required' ? 'not_required' : 'pending';
    return create(
      q,
      'bookings',
      'BKG',
      initialStatus,
      {
        ...dates(b),
        period: b.period,
        city: l.city,
        title: l.title,
        category: l.category,
        customer: c.name,
        assigned: b.assigned || admin,
        terms: b.terms || '',
        agreement: initialAgreement,
        deposit: Number(l.deposit_paise),
        tax: amount(b.tax || 0),
        advance: 0,
        owner: 0,
        rent: 0,
      },
      { customer_id: customer, listing_id: l.id, owner_id: l.owner_id, enquiry_id: b.enquiry_id || null },
    );
  }
  const [r] = await q(
    "SELECT * FROM moveon.operations WHERE id=$1 AND section IN ('calendar','bookings') FOR UPDATE",
    b.id,
  );
  revision(r, b);
  let status = r.status;
  const d = r.data;
  if (r.section === 'calendar') {
    ensure(action === 'release' && status !== 'released', 422);
    required(b.reason);
    await q('DELETE FROM moveon.reserved_days WHERE operation=$1', r.id);
    return save(q, r, 'released', d);
  }
  if (action === 'await_confirmation') {
    ensure(['pending', 'draft'].includes(status), 409, 'Only draft bookings can be sent for confirmation.');
    return save(q, r, 'awaiting_confirmation', d);
  }
  const entries = await q('SELECT * FROM moveon.operations WHERE booking_id=$1', r.id);
  const t = totals(r, entries);
  if (action === 'confirm' || action === 'edit') {
    ensure(['pending', 'draft', 'awaiting_confirmation', 'confirmed', 'active'].includes(status), 403);
    if (!finance) {
      ensure(
        !b.advance && !b.dueDate && !b.quotedOwner && !b.quotedPrice && !b.tax && !b.discount,
        403,
        'Finance permission required for quotes or payment terms.',
      );
    }
    if (action === 'edit') {
      ensure(
        finance ||
          (d.rule !== 'agreed quote' &&
            !entries.some(
              (e) =>
                ['discount', 'commission', 'owner_adjustment'].includes(e.data.kind) && e.status !== 'failed',
            )),
        403,
        'Finance permission required to edit quotes or discounted bookings.',
      );
      required(b.reason);
      const range = dates(b);
      ensure(
        status !== 'active' || (range.start === d.start && range.end >= d.end),
        422,
        'Only extend an active rental.',
      );
      Object.assign(d, range, { terms: b.terms ?? d.terms });
    } else ensure(['pending', 'draft', 'awaiting_confirmation'].includes(status), 409);
    if (action === 'confirm') {
      // Serialize before reading the rate. Upgrading two shared listing locks can deadlock.
      await q('SELECT id FROM moveon.listings WHERE id=$1 FOR NO KEY UPDATE', r.listing_id);
      const [rate] = await q(
        "SELECT r.*,l.min_duration,l.min_unit,l.max_duration,l.max_unit,l.available_from::text FROM moveon.rates r JOIN moveon.listings l ON l.id=r.listing_id WHERE r.listing_id=$1 AND r.period=$2 AND l.status='published' AND NOT r.needs_recheck AND l.owner_id=$3 FOR SHARE",
        r.listing_id,
        d.period,
        r.owner_id,
      );
      ensure(rate, 422, 'Check the listing, rental type and pricing.');
      if (rate.quote_required) {
        ensure(finance, 403, 'Finance permission required to confirm quoted bookings.');
        required(b.reason);
      }
      d.monthDays = Number(config.monthDays || 30);
      d.min = Number(rate.min_duration) * { days: 1, weeks: 7, months: d.monthDays }[rate.min_unit];
      d.max = rate.max_duration
        ? Number(rate.max_duration) * { days: 1, weeks: 7, months: d.monthDays }[rate.max_unit]
        : null;
      d.availableFrom = rate.available_from;
      d.unitOwner = rate.quote_required ? amount(b.quotedOwner) : Number(rate.owner_paise);
      d.unitPrice = rate.quote_required ? amount(b.quotedPrice) : Number(rate.customer_paise);
      ensure(d.unitPrice >= d.unitOwner && d.unitPrice > 0, 422, 'Check the agreed quote.');
      d.rule = rate.quote_required
        ? 'agreed quote'
        : rate.commission_type === 'fixed'
          ? 'Fixed ' + Number(rate.commission_value) / 100 + ' INR'
          : rate.commission_value + '% of owner rate';
      status = 'confirmed';
    }
    if (!['pending', 'draft', 'awaiting_confirmation'].includes(status)) {
      ensure(
        d.days >= d.min && (!d.availableFrom || d.start >= d.availableFrom),
        422,
        'Dates are outside the vehicle availability or rental duration limits.',
      );
      if (d.max && d.days > d.max) {
        ensure(finance, 403, 'Finance permission required to override maximum rental duration.');
        ensure(
          b.confirm === true && typeof b.reason === 'string' && b.reason.trim(),
          409,
          'Exceeds maximum rental duration. Confirm with a reason to override.',
        );
      }
      const units =
        d.period === 'event'
          ? 1
          : Math.ceil(d.days / { daily: 1, weekly: 7, monthly: d.monthDays }[d.period]);
      d.owner = units * d.unitOwner;
      d.rent = units * d.unitPrice;
      ensure(Number.isSafeInteger(d.rent) && d.rent > 0, 422);
      d.advance = b.advance
        ? amount(b.advance)
        : action === 'edit'
          ? d.advance
          : Math.round((d.rent * Number(config.advancePercent || 0)) / 100);
      ensure(d.advance <= d.rent, 422);
      d.dueDate = b.dueDate
        ? date(b.dueDate)
        : action !== 'edit' && config.dueDays
          ? add(today(), Number(config.dueDays))
          : d.dueDate;
      await reserve(q, r);
    }
  } else if (action === 'cancel') {
    ensure(['pending', 'draft', 'awaiting_confirmation', 'confirmed'].includes(status), 409);
    const hasMoney = entries.some((e) => e.status !== 'failed');
    if (!finance) {
      ensure(
        !hasMoney && !Number(b.fee || 0) && !Number(b.ownerFee || 0) && !b.refundDue,
        403,
        'Finance permission required when money, fees or refunds apply.',
      );
    }
    d.reason = required(b.reason);
    d.cancellation = required(b.cancellation);
    d.cancelled = today();
    d.fee = amount(b.fee || 0);
    d.ownerFee = amount(b.ownerFee || 0);
    ensure(d.fee >= d.ownerFee, 422);
    d.refundDue = b.refundDue
      ? date(b.refundDue)
      : config.refundDays
        ? add(today(), Number(config.refundDays))
        : null;
    status = 'cancelled';
  } else if (action === 'dispute') {
    d.dispute = d.dispute ? '' : required(b.reason);
    required(b.reason);
  } else if (action === 'agreement' || action === 'condition') {
    if (action === 'agreement' && (b.exempt === true || b.agreement === 'not_required')) {
      d.agreement = 'not_required';
    } else {
      ensure(b.file, 422, 'Attach a file.');
      if (action === 'agreement') d.agreement = 'signed';
    }
  } else if (action === 'handover' || action === 'return') {
    const hand = action === 'handover';
    ensure(status === (hand ? 'confirmed' : 'active'), 409);
    if (hand) {
      const unsigned = !['signed', 'not_required'].includes(d.agreement),
        unpaid = t.balance > 0 || t.depositDue > 0;
      ensure(
        !((unsigned && config.signed === 'yes') || (unpaid && config.paid === 'yes')),
        409,
        'Handover blocked by policy.',
      );
      ensure(!(unsigned || unpaid) || b.confirm, 409, 'Pending agreement or payment. Confirm to proceed.');
      await reserve(q, r);
    }
    const time = b.time ? new Date(b.time + '+05:30') : new Date();
    ensure(
      Number.isFinite(+time) && time <= new Date() && (hand || time >= new Date(d.handover.time)),
      422,
      'Check handover and return times.',
    );
    d[action] = { time: time.toISOString(), notes: required(b.notes), admin };
    status = hand ? 'active' : 'completed';
    if (!hand) {
      d.completed = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(time);
      d.early = d.completed < d.end;
      d.refundDue = b.refundDue
        ? date(b.refundDue)
        : config.refundDays
          ? add(today(), Number(config.refundDays))
          : null;
    }
  } else ensure(false, 422);
  if (status === 'cancelled') await q('DELETE FROM moveon.reserved_days WHERE operation=$1', r.id);
  if (action === 'return') {
    const returned = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(
      new Date(d.return.time),
    );
    await q('DELETE FROM moveon.reserved_days WHERE operation=$1 AND day>$2', r.id, returned);
    await q(
      'INSERT INTO moveon.reserved_days(listing_id,day,operation) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
      r.listing_id,
      returned,
      r.id,
    );
  }
  await evidence(q, r, b, admin, Math.min(uploads.maxBytes, Number(config?.fileMB || 10) * 1048576));
  const result = await save(q, r, status, d);
  const after = totals(result, entries);
  ensure(
    (after.commission >= 0 || after.commission >= t.commission) &&
      after.owner >= after.payout &&
      after.due >= 0,
    422,
    'Resolve financial adjustments first.',
  );
  return result;
}

export async function movement(q, b, admin, superAdmin, config = {}) {
  const [r] = await q("SELECT * FROM moveon.operations WHERE section='bookings' AND id=$1 FOR UPDATE", b.id);
  revision(r, b);
  required(b.reason);
  ensure(
    ['confirmed', 'active', 'completed', 'cancelled'].includes(r.status),
    409,
    'Confirm the booking first.',
  );
  const entries = await q('SELECT * FROM moveon.operations WHERE booking_id=$1', r.id);
  const t = totals(r, entries);
  const reservedPayouts = entries.filter(
    (e) => e.data.kind === 'payout' && ['pending', 'processing', 'on_hold'].includes(e.status),
  );
  const committed = reservedPayouts.reduce((sum, e) => sum + e.data.amount, 0);
  // The booking lock serializes retries even when the caller supplies a fresh command key.
  function checkDuplicate(data, excludeId) {
    const ref = data.transaction.trim().toLowerCase();
    ensure(
      !entries.some(
        (e) =>
          e.id !== excludeId &&
          e.status !== 'failed' &&
          e.data.kind === data.kind &&
          e.data.amount === data.amount &&
          e.data.transaction?.trim().toLowerCase() === ref &&
          !entries.some((other) => other.data.kind === 'reversal' && other.data.original === e.id),
      ),
      409,
      'This transaction is already recorded for this booking.',
    );
  }
  if (b.action === 'settle') {
    const old = entries.find((e) => e.id === b.entry);
    ensure(
      old &&
        old.revision === b.entryRevision &&
        ['on_hold', 'pending', 'processing', 'failed'].includes(old.status),
      409,
      'This record was already changed. Reload before continuing.',
    );
    const payout = old.data.kind === 'payout';
    ensure(
      (payout ? ['paid', 'processing', 'failed', 'on_hold'] : ['received', 'failed']).includes(b.status) &&
        b.status !== old.status,
      422,
      'Choose a new status.',
    );
    if (b.status !== 'failed') checkDuplicate(old.data, old.id);
    if (payout && b.status !== 'failed')
      ensure(
        t.eligible &&
          old.data.amount + committed - (reservedPayouts.includes(old) ? old.data.amount : 0) <= t.payable,
        409,
        'Payout not eligible.',
      );
    if (b.status === 'received')
      ensure(
        b.confirm === true || old.data.amount <= (old.data.kind === 'deposit' ? t.depositDue : t.balance),
        409,
        'Confirm the amount above the balance.',
      );
    const posted = date(b.date);
    ensure(posted <= today(), 422);
    const result = await save(q, old, b.status, { ...old.data, reason: b.reason, admin, date: posted });
    const remaining = totals(
      r,
      entries.map((e) => (e === old ? result : e)),
    ).payable;
    ensure(
      remaining >= committed - (reservedPayouts.includes(old) ? old.data.amount : 0),
      409,
      'Insufficient owner balance.',
    );
    await evidence(
      q,
      result,
      { ...b, action: 'proof' },
      admin,
      Math.min(uploads.maxBytes, Number(config?.fileMB || 10) * 1048576),
    );
    await save(q, r, r.status, r.data);
    return result;
  }
  const { kind } = b;
  const payment = ['advance', 'balance', 'additional', 'deposit'].includes(kind);
  const refund = ['refund', 'deposit_refund'].includes(kind);
  const payout = kind === 'payout';
  const settlement = kind === 'cancellation_settlement';
  const remittance = kind === 'owner_remittance';
  ensure(
    payment ||
      refund ||
      payout ||
      settlement ||
      remittance ||
      ['charge', 'deduction', 'discount', 'commission', 'owner_adjustment', 'reversal'].includes(kind),
    422,
  );
  let status = 'posted';
  if (payment || payout) {
    status = b.status;
    ensure(
      (payment
        ? ['pending', 'received', 'failed']
        : ['pending', 'processing', 'paid', 'failed', 'on_hold']
      ).includes(status),
      422,
    );
  }
  let n = amount(b.amount || 0);
  const data = { kind, reason: b.reason, date: date(b.date), city: r.data.city, title: r.data.title, admin };
  ensure(data.date <= today(), 422, 'Cannot post future payments.');
  if (refund || kind === 'reversal') {
    const original = entries.find((e) => e.id === b.original);
    const linked = entries.filter((e) => e.data.original === b.original);
    ensure(
      original && original.status === 'received' && !linked.some((e) => e.data.kind === 'reversal'),
      409,
      'Select an unreversed payment.',
    );
    data.original = b.original;
    if (refund) {
      ensure(
        (kind === 'deposit_refund') === (original.data.kind === 'deposit') &&
          n + linked.reduce((s, e) => s + e.data.amount, 0) <= original.data.amount,
        422,
        'Check the refundable amount and purpose.',
      );
      status = 'refunded';
    } else {
      ensure(!linked.length, 409, 'Already refunded.');
      n = original.data.amount;
    }
  }
  ensure(n > 0, 422, 'Enter a positive amount.');
  data.amount = n;
  if (payment || refund || payout || settlement || remittance) {
    Object.assign(data, {
      method: required(b.method),
      transaction: required(b.transaction),
      payer: required(b.payer),
      recipient: required(b.recipient),
    });
    ensure(
      [data.method, data.payer, data.recipient, b.holder || ''].every((v) => !/(?:\d[ -]*){5}/.test(v)),
      422,
      'Do not enter bank account numbers.',
    );
    if (['advance', 'balance', 'additional', 'refund'].includes(kind)) {
      const party = (refund ? data.payer : data.recipient).trim().toLowerCase();
      const role = b.collector || party;
      ensure(
        ['moveon', 'owner'].includes(role) && (!['moveon', 'owner'].includes(party) || party === role),
        422,
        'Specify whether Moveon or the owner handled the payment.',
      );
      data.collector = role;
    }
    if (remittance || settlement || payout)
      ensure(!t.collectorReview, 409, 'Review historical payment collectors before owner settlement.');
    if (remittance) ensure(n <= t.ownerReceivable, 409, 'Amount exceeds the balance due from the owner.');
    if (settlement) {
      ensure(
        r.status === 'cancelled' &&
          r.data.ownerFee > 0 &&
          !r.data.dispute &&
          !t.balance &&
          !t.held &&
          n <= Math.min(t.payable, r.data.ownerFee - t.payout),
        409,
        'Settle only an agreed cancellation share after clearing the customer balance, deposit and disputes.',
      );
      status = 'paid';
    }
    if (payment && status === 'received')
      ensure(
        n <= (kind === 'deposit' ? t.depositDue : t.balance) || b.confirm === true,
        409,
        'Amount exceeds the balance. Confirm to continue.',
      );
    if (kind === 'deposit') data.holder = required(b.holder);
  }
  if (payout)
    ensure(
      t.eligible && n + committed <= t.payable,
      409,
      'Payout requires a completed, fully paid, undisputed booking with sufficient owner balance.',
    );
  if (kind === 'charge' || kind === 'deduction') {
    ensure(['owner', 'moveon', 'third party'].includes(b.beneficiary), 422);
    Object.assign(data, { beneficiary: b.beneficiary, payer: required(b.payer), type: required(b.type) });
  }
  if (kind === 'discount') {
    data.ownerShare = amount(b.ownerShare);
    ensure(data.ownerShare <= n, 422, 'Owner share exceeds the discount.');
  }
  if (data.transaction) {
    checkDuplicate(data);
    const existing = await q(
      "SELECT reference FROM moveon.operations WHERE section='finance' AND lower(btrim(data->>'transaction'))=lower(btrim($1)) AND status<>'failed'",
      data.transaction,
    );
    ensure(
      !existing.length || b.confirm === true,
      409,
      'This transaction reference was already recorded. Confirm to continue.',
    );
  }
  const entry = await create(q, 'finance', payout || settlement ? 'OUT' : 'PAY', status, data, {
    booking_id: r.id,
    listing_id: r.listing_id,
    customer_id: r.customer_id,
    owner_id: r.owner_id,
  });
  const after = totals(r, entries.concat(entry));
  if (after.commission < Math.min(t.commission, 0))
    ensure(
      superAdmin && b.confirm === true,
      409,
      'Negative commission requires Super Admin confirmation and a reason.',
    );
  ensure(
    after.held >= 0 &&
      after.owner >= after.payout + committed &&
      after.payable >= committed &&
      after.due >= 0,
    422,
    'Adjustment exceeds the remaining amount.',
  );
  await evidence(
    q,
    entry,
    { ...b, action: 'proof' },
    admin,
    Math.min(uploads.maxBytes, Number(config?.fileMB || 10) * 1048576),
  );
  await save(q, r, r.status, r.data);
  return entry;
}
