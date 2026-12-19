import { AvailabilityCalendar } from './AvailabilityCalendar';
import { VehicleEditor } from './VehicleEditor';
import { Wizard } from './listing/Wizard';
import type { Answers } from './listing/model';
import { useState, useEffect } from 'react';
import { admin, human, money } from '../services/admin';
import {
  csv,
  choices,
  fieldLabel,
  show,
  type Item,
  type Filters,
  type ResponseData,
} from '../services/operations';
import { OperationForm } from './OperationForm';
import { today } from '../../shared/enquiries';
import { AdminRequests } from './AdminRequests';

const filters: Filters = {
  dashboard: 'city from to',
  fleet: 'city category owner_id status maxPrice',
  enquiries: 'city source period assigned status from to requestedFrom requestedTo',
  bookings: 'city period status from to',
  finance: 'city kind from to',
  calendar: 'view window city category owner_id listing_id',
  owners: 'city account',
  customers: 'city account',
  activity: 'admin record action from to',
};
const actions: Filters = {
  bookings: 'create',
  owners: 'add',
  customers: 'add',
  calendar: 'block',
  options: 'add',
  locations: 'add',
  staff: 'add',
  drafts: 'add',
  settings: 'add',
  content: 'add',
};
type Location = { section: string; filters: Filters; id?: string; action?: string; seed?: Item };
function queryFor({ section, filters, id }: Location) {
  const f: Filters = id ? { id } : { ...filters };
  if (section === 'calendar' && !id) {
    f.window ||= today();
    const day = new Date(f.window);
    if (f.view === 'month') {
      day.setUTCDate(1);
      f.window = day.toISOString().slice(0, 10);
      day.setUTCMonth(day.getUTCMonth() + 1, 0);
    } else if (f.view !== 'day') day.setUTCDate(day.getUTCDate() + 6);
    f.until = day.toISOString().slice(0, 10);
  }
  return 'ops/' + section + '?' + new URLSearchParams(f);
}
export function Operations({ initial, access, view }: { initial: string; access: string[]; view: string }) {
  const [stack, setStack] = useState<Location[]>([
    {
      section: initial,
      filters:
        initial === 'fleet' && view !== 'fleet'
          ? view === 'featured'
            ? { featured: 'yes' }
            : { status: view }
          : {},
    },
  ]);
  const here = stack[stack.length - 1];
  const { section, filters: f, id, action, seed } = here;
  const [data, setData] = useState<ResponseData>();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [version, reload] = useState(0);
  const path = queryFor(here);
  const params = new URLSearchParams(path.split('?')[1]);
  useEffect(() => {
    let live = true;
    admin<ResponseData>(path)
      .then((d) => {
        if (live) setData(d);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [path, version]);
  function navigate(next: Location[]) {
    setMessage('');
    setError('');
    setData(undefined);
    setStack(next);
    reload((n) => n + 1);
  }
  const back = () => navigate(stack.slice(0, -1));
  const go = (section: string, id?: string, filters: Filters = {}, action?: string, seed?: Item) =>
    navigate([...stack, { section, id, filters, action, seed }]);
  const filter = (fields: Filters) => navigate([...stack.slice(0, -1), { section, filters: fields }]);
  const open = (a: string) => go(section, id, f, a);
  const can = (k: string) => access.includes(k);
  const row = id ? data?.rows[0] : undefined;
  const report = section === 'dashboard' || !!f.report;
  const page = Number(f.page || 0);
  const fail = (e: Error) => setError(e.message);
  async function save(b: Record<string, unknown>) {
    const result = await admin<{ id: string; code?: string }>('ops/' + section, b);
    if (section === 'bookings' && b.action === 'create')
      navigate([...stack.slice(0, -1), { section, id: result.id, filters: {} }]);
    else if (action) back();
    else navigate(stack);
    setMessage(result.code ? 'Copy this local login code now. It is shown once. ' + result.code : 'Saved');
  }
  function link(section: string, label: string, key?: unknown, fields: Filters = {}) {
    return can(section) || (['fleet', 'drafts'].includes(section) && can('vehicles')) ? (
      <button onClick={() => go(section, key ? String(key) : undefined, fields)}>{label}</button>
    ) : null;
  }
  function detail(r: Item) {
    const status = String(r.status);
    const phone = String(r.phone || r.mobile || '');
    const contact = ['owners', 'customers', 'enquiries'].includes(section);
    const booking = section === 'bookings';
    const closed = ['completed', 'cancelled'].includes(status);
    return (
      <>
        <div className="rq-box">
          <h2>
            {String(r.reference || r.name || r.id)}{' '}
            {r.status != null && <span className="rq-chip">{human(status)}</span>}
          </h2>
          {r.possible_matches instanceof Array && r.possible_matches.length > 0 && (
            <p>Possible existing {section === 'owners' ? 'owner' : 'customer'}. Review before linking.</p>
          )}
          {section === 'finance' && ['pending', 'processing', 'on_hold', 'failed'].includes(status) && (
            <button onClick={() => open('settle')}>Update payment status</button>
          )}
          {section === 'finance' && (
            <h3>
              {['received', 'paid', 'refunded'].includes(status)
                ? 'Manual transaction receipt'
                : 'Transaction record'}{' '}
              · {show('amount', r.amount)}
            </h3>
          )}
          {section === 'content' && (
            <article className="my-4 whitespace-pre-wrap">
              <h2>{String(r.name)}</h2>
              {String(r.text)}
              {r.image ? <img className="max-h-48" src={String(r.image)} alt="" /> : null}
            </article>
          )}
          <dl className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 my-5">
            {Object.entries(r)
              .filter(
                ([k, v]) =>
                  v != null && v !== '' && !['files', 'id', 'revision', 'entries', 'history'].includes(k),
              )
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{fieldLabel(k)}</dt>
                  <dd>{show(k, v)}</dd>
                </div>
              ))}
          </dl>
          {['entries', 'history'].map(
            (k) =>
              Array.isArray(r[k]) &&
              r[k].map((e: Item, i: number) => (
                <div className="py-2 border-t" key={i}>
                  {k === 'entries' ? (
                    <button onClick={() => go('finance', e.id)}>
                      {String(e.reference)} · {show('kind', e.kind)} · {show('amount', e.amount)} ·{' '}
                      {show('status', e.status)}
                    </button>
                  ) : (
                    show(k, e)
                  )}
                </div>
              )),
          )}
          <div className="flex flex-wrap gap-3 print:hidden">
            {r.files?.map((file) => (
              <button
                key={file.id}
                onClick={() =>
                  admin<{ url: string }>('ops/proof', { id: file.id })
                    .then((x) => window.open(x.url, '_blank', 'noopener'))
                    .catch(fail)
                }
              >
                View {file.purpose} ↗
              </button>
            ))}
            {contact && phone && (
              <>
                <a href={'tel:' + phone}>Call{section === 'enquiries' ? ' customer' : ''}</a>
                <a
                  href={
                    'https://wa.me/' +
                    String(r.whatsapp || phone).replace(/\D/g, '') +
                    '?text=' +
                    encodeURIComponent('Regarding ' + r.reference)
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp{section === 'enquiries' ? ' customer' : ''} ↗
                </a>
                {r.email ? <a href={'mailto:' + r.email}>Email{section === 'enquiries' ? ' customer' : ''}</a> : null}
              </>
            )}
            {section === 'enquiries' && Boolean(r.owner_mobile || r.owner_email) && (
              <>
                {r.owner_mobile ? <a href={'tel:' + String(r.owner_mobile)}>Call owner</a> : null}
                {(r.owner_whatsapp || r.owner_mobile) ? (
                  <a
                    href={
                      'https://wa.me/' +
                      String(r.owner_whatsapp || r.owner_mobile).replace(/\D/g, '') +
                      '?text=' +
                      encodeURIComponent('Regarding ' + r.reference + (r.listing_title ? ' · ' + r.listing_title : ''))
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp owner ↗
                  </a>
                ) : null}
                {r.owner_email ? <a href={'mailto:' + String(r.owner_email)}>Email owner</a> : null}
              </>
            )}
            {['owners', 'customers', 'staff', 'settings', 'locations', 'options'].includes(section) && (
              <button onClick={() => open('update')}>Edit</button>
            )}
            {section === 'drafts' && status === 'draft' && (
              <>
                <button onClick={() => open('update')}>Edit draft</button>
                <button onClick={() => open('register')}>Continue registration</button>
                <button
                  onClick={() =>
                    save({
                      action: 'archive',
                      key: crypto.randomUUID(),
                      id,
                      revision: r.revision,
                      name: r.name,
                    }).catch(fail)
                  }
                >
                  Archive
                </button>
              </>
            )}
            {section === 'content' && status === 'draft' && (
              <>
                <button onClick={() => open('update')}>Edit draft</button>
                <button
                  onClick={() =>
                    save({
                      key: crypto.randomUUID(),
                      id,
                      revision: r.revision,
                      name: r.name,
                      action: 'publish',
                    }).catch(fail)
                  }
                >
                  Publish preview
                </button>
              </>
            )}
            {section === 'fleet' &&
              can('documents') &&
              can('finance') &&
              can('owners') &&
              status !== 'archived' && (
                <button onClick={() => open('specifications')}>Edit specifications, rates and files</button>
              )}
            {section === 'fleet' && <button onClick={() => open('update')}>Featured order</button>}
            {section === 'enquiries' && status !== 'converted' && (
              <>
                <button onClick={() => open('update')}>Follow up / assign</button>
                {can('bookings') && (
                  <button className="solid" onClick={() => go('bookings', undefined, {}, 'convert', r)}>
                    Convert to booking
                  </button>
                )}
              </>
            )}
            {r.listing_id && section !== 'fleet' ? link('fleet', 'Vehicle', r.listing_id) : null}
            {r.owner_id ? link('owners', 'Owner', r.owner_id) : null}
            {r.customer_id ? link('customers', 'Customer', r.customer_id) : null}
            {r.booking_id ? link('bookings', 'Booking', r.booking_id) : null}
            {r.enquiry_id ? link('enquiries', 'Original enquiry', r.enquiry_id) : null}
            {['owners', 'customers', 'fleet'].includes(section) && (
              <>
                {section === 'owners' && link('fleet', 'Vehicles', null, { owner_id: r.id })}
                {['bookings', 'enquiries', 'finance'].map((s) => (
                  <span key={s}>
                    {link(s, human(s), null, {
                      [section === 'fleet'
                        ? 'listing_id'
                        : section === 'owners'
                          ? 'owner_id'
                          : 'customer_id']: r.id,
                    })}
                  </span>
                ))}
              </>
            )}
            {section === 'calendar' && <button onClick={() => open('release')}>Release block</button>}
            {['bookings', 'enquiries', 'fleet'].includes(section) &&
              link('calendar', 'Check availability', null, {
                window: String(r.start || today()),
                view: 'month',
                listing_id: String(r.listing_id || (section === 'fleet' ? r.id : '')),
              })}
            {booking && (
              <>
                {[
                  'dispute',
                  ...(!closed
                    ? [
                        'agreement',
                        'edit',
                        'condition',
                        status === 'active' ? 'return' : 'cancel',
                        status === 'confirmed' ? 'handover' : ['pending', 'draft', 'awaiting_confirmation'].includes(status) ? 'confirm' : '',
                      ]
                    : []),
                ]
                  .filter(Boolean)
                  .map((a) => (
                    <button key={a} onClick={() => open(a)}>
                      {human(a)}
                    </button>
                  ))}
                {can('finance') && !['pending', 'draft', 'awaiting_confirmation'].includes(status) && (
                  <button className="solid" onClick={() => go('finance', undefined, {}, 'finance', r)}>
                    Record transaction
                  </button>
                )}
              </>
            )}
            {['bookings', 'finance'].includes(section) && (
              <button onClick={() => window.print()}>Print / save PDF</button>
            )}
            {link('activity', 'Activity history', null, { record: r.id })}
          </div>
        </div>
        {section === 'fleet' && can('owners') && <AdminRequests initialId={r.id} />}
      </>
    );
  }
  function select(r: Item) {
    if (section === 'notifications') {
      admin('ops/notifications', { id: r.id, key: crypto.randomUUID() })
        .then(() => go(r.section === 'vehicles' ? 'fleet' : String(r.section), String(r.record)))
        .catch(fail);
    } else if (report)
      go(
        String(r.section || (r.source ? 'enquiries' : r.full_name && r.category ? 'fleet' : 'owners')),
        r.id,
      );
    else if (section === 'calendar' && ['active', 'confirmed', 'tentative'].includes(String(r.status)))
      go(r.status === 'tentative' ? 'enquiries' : 'bookings', r.id);
    else go(section, r.id);
  }
  return (
    <div className="requests grid gap-5 min-w-0">
      <div className="flex gap-2 items-center flex-wrap print:hidden">
        {stack.length > 1 && <button onClick={back}>← Back</button>}
        <h2>{human(section)}</h2>
        <button onClick={() => navigate(stack)}>Reload</button>
        {!id && !action && actions[section] && !(section === 'settings' && data?.count) ? (
          <button className="solid" onClick={() => open(actions[section])}>
            {section === 'calendar'
              ? 'Block dates'
              : section === 'bookings'
                ? 'Create booking'
                : section === 'content'
                  ? 'New draft'
                  : 'Add'}
          </button>
        ) : null}
        {!id && !action && can('export') && !!data?.count && (
          <button
            onClick={() =>
              admin<ResponseData>(path + '&export=1')
                .then((result) => csv(result.rows, section))
                .catch(fail)
            }
          >
            Export CSV
          </button>
        )}
      </div>
      {message && (
        <div role="status" className="rq-box">
          {message}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">Loading…</p>}
      {data &&
        (action === 'specifications' && id ? (
          <VehicleEditor id={id} done={back} />
        ) : action === 'register' && row ? (
          <div className="lv lv-register">
            <Wizard
              initialAnswers={
                (row.answers as Answers) || {
                  'vehicle.title': String(row.name),
                  'vehicle.category': String(row.category || ''),
                  'vehicle.city': String(row.city || ''),
                }
              }
              adminDraft={{
                id: row.id,
                revision: Number(row.revision),
                save: (answers) =>
                  save({
                    key: crypto.randomUUID(),
                    action: 'answers',
                    id: row.id,
                    revision: row.revision,
                    answers,
                  }),
              }}
            />
          </div>
        ) : action ? (
          <OperationForm
            key={action}
            row={seed || row}
            options={data.choices}
            canFinance={can('finance')}
            section={section}
            action={action}
            cancel={back}
            save={save}
          />
        ) : row ? (
          detail(row)
        ) : (
          <>
            {section === 'dashboard' && (
              <div className="flex gap-2 flex-wrap">
                {link('drafts', 'Add vehicle')}
                {link('fleet', 'Review submissions', null, { status: 'submitted' })}
                {can('bookings') && (
                  <button onClick={() => go('bookings', undefined, {}, 'create')}>Create booking</button>
                )}
                {can('finance') && link('bookings', 'Record payment')}
              </div>
            )}
            {section === 'finance' && (
              <div className="flex gap-2 flex-wrap">
                <button onClick={() => filter({})}>Payment Records</button>
                {[
                  'Security Deposits',
                  'Commissions',
                  'Owner Payouts',
                  'Additional Charges / Refunds',
                  'Financial reports',
                ].map((v, i) => (
                  <button
                    key={v}
                    onClick={() =>
                      filter(
                        i === 4
                          ? { report: '1' }
                          : i === 1
                            ? { report: '1', metric: 'Commission earned' }
                            : { group: String(i) },
                      )
                    }
                  >
                    {v}
                  </button>
                ))}
                {link('bookings', 'Record transaction')}
              </div>
            )}
            {section === 'staff' && link('activity', 'Activity history')}
            {section === 'notifications' && (
              <p>Local email log · Not sent. Configure recipients and templates in Settings.</p>
            )}
            <div className="rq-box">
              <form
                key={path}
                className="grid sm:grid-cols-2 xl:grid-cols-4 items-end gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  filter({
                    ...f,
                    ...(Object.fromEntries(new FormData(e.currentTarget)) as Filters),
                    page: '0',
                  });
                }}
              >
                {[
                  'search',
                  ...(report ? ['groupBy'] : []),
                  ...(filters[section]?.split(' ') || []),
                  'sort',
                ].map((k) => {
                  const values = choices(section, k);
                  const list = data.choices[k];
                  return (
                    <label key={k}>
                      {fieldLabel(k)}
                      {list ? (
                        <select name={k} defaultValue={f[k] || ''}>
                          <option value="">All</option>
                          {list.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      ) : values ? (
                        <select name={k} defaultValue={f[k] || (k === 'view' ? 'week' : '')}>
                          {!['view', 'sort'].includes(k) && <option value="">All</option>}
                          {values.split('|').map((v) => (
                            <option key={v} value={v}>
                              {human(v)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          name={k}
                          type={
                            ['from', 'to', 'window', 'requestedFrom', 'requestedTo'].includes(k)
                              ? 'date'
                              : 'text'
                          }
                          defaultValue={f[k] || (k === 'window' ? today() : '')}
                        />
                      )}
                    </label>
                  );
                })}
                <div className="flex gap-2 py-2">
                  <button className="solid">Apply</button>
                  <button type="button" onClick={() => filter({})}>
                    Reset
                  </button>
                </div>
              </form>
              {report && (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 mt-6">
                  {data.metrics?.map((m) => (
                    <button
                      key={m.label}
                      style={{ textAlign: 'left', borderRadius: 16, padding: '14px 18px' }}
                      className={f.metric === m.label ? 'solid' : ''}
                      onClick={() => filter({ ...f, metric: m.label, page: '0' })}
                    >
                      <span className="block text-xs">{m.label}</span>
                      <strong className="block font-headline text-lg mt-1">
                        {m.value && m.value !== 'days' ? money(m.total) : m.total}
                      </strong>
                    </button>
                  ))}
                </div>
              )}
              {section === 'calendar' && data.calendar && (
                <AvailabilityCalendar
                  start={params.get('window')!}
                  end={params.get('until')!}
                  entries={data.calendar}
                  open={select}
                  move={(window) => filter({ ...f, window, page: '0' })}
                />
              )}
              {section === 'dashboard' && !f.metric && !!data.recent?.length && (
                <>
                  <h3>Recent enquiries and bookings</h3>
                  {data.recent.map((r) => (
                    <div className="rq-row" key={r.id}>
                      <strong>{String(r.reference)}</strong>
                      <span>{String(r.name || r.customer)}</span>
                      <span>{String(r.status)}</span>
                      <button onClick={() => select(r)}>Open</button>
                    </div>
                  ))}
                </>
              )}
              <h3>
                {f.metric || 'Records'} · {data.count}
              </h3>
              {!data.count && (
                <p>
                  {report && !f.metric ? 'Select a metric to see matching records.' : 'No matching records.'}
                </p>
              )}
              {data.rows.map((r) => (
                <div className="rq-row" key={r.id}>
                  <div>
                    {r.photo ? (
                      <img className="rounded-lg w-20 mb-1" alt="" src={'/api/admin/photos/' + r.photo} />
                    ) : null}
                    <b>{show('reference', r.reference || r.name || r.action || r.id)}</b>
                    <p>
                      {[
                        r.title,
                        r.name,
                        r.full_name,
                        r.customer,
                        r.phone,
                        r.city,
                        r.listing_title,
                        r.section,
                        r.admin,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div>
                    {r.prices ? <p>{show('prices', r.prices)}</p> : null}
                    {r.rent != null && (
                      <p>
                        {show('rent', r.rent)}
                        {r.payment != null ? ' · ' + show('payment', r.payment) : ''}
                      </p>
                    )}
                    {[
                      r.kind,
                      r.period,
                      r.start,
                      r.end,
                      r.source,
                      r.date || (!r.start && show('created_at', r.created_at)),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    {r.amount != null && <b> · {show('amount', r.amount)}</b>}
                  </div>
                  <div>
                    <span className="rq-chip">
                      {show(
                        'status',
                        section === 'notifications'
                          ? r.read
                            ? 'Read'
                            : 'Unread'
                          : r.status || r.account || r.action || (r.active ? 'Active' : 'Inactive'),
                      )}
                    </span>
                    <p>
                      {[
                        r.approval,
                        r.publication,
                        r.action,
                        r.payment,
                        r.agreement,
                        show('labels', r.labels || []),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div>
                    {section === 'notifications' && (
                      <>
                        <p>
                          {String(r.message)} · Attempt {String(r.attempt)}
                        </p>
                        {!!r.failure && can('settings') ? (
                          <button
                            onClick={() =>
                              save({ action: 'retry', key: crypto.randomUUID(), id: r.id }).catch(fail)
                            }
                          >
                            Retry · {String(r.failure)}
                          </button>
                        ) : null}
                      </>
                    )}
                    <button onClick={() => select(r)}>Open</button>
                  </div>
                </div>
              ))}
              {data.count > 15 && (
                <div className="flex gap-3">
                  <button disabled={!page} onClick={() => filter({ ...f, page: String(page - 1) })}>
                    Previous
                  </button>
                  <button
                    disabled={(page + 1) * 15 >= data.count}
                    onClick={() => filter({ ...f, page: String(page + 1) })}
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </>
        ))}
    </div>
  );
}
