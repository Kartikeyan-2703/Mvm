import { RequestAccess } from './RequestAccess';
import { useState, useEffect, type ReactNode } from 'react';
import { admin, human, money, type Detail, type Row } from '../services/admin';
import { calculatePrice } from '../../../shared/pricing';
import { documentTypes } from '../../../shared/listingValidation';
import './requests.css';

export function AdminGate({ children }: { children: (name: string, logout: () => void) => ReactNode }) {
  const [name, setName] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const reset = () => setName('');
    window.addEventListener('admin-expired', reset);
    admin<{ admin: string }>('me')
      .then((v) => setName(v.admin))
      .catch(reset);
    return () => window.removeEventListener('admin-expired', reset);
  }, []);
  if (name === null) return <p>Checking session…</p>;
  if (name)
    return children(name, () => {
      void admin('logout', {})
        .then(() => setName(''))
        .catch(() => window.location.reload());
    });
  return (
    <main className="requests min-h-screen bg-surface-low grid place-items-center p-4">
      <form
        className="rq-box max-w-md grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            setName(
              (await admin<{ admin: string }>('login', Object.fromEntries(new FormData(e.currentTarget))))
                .admin,
            );
            setError('');
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <b className="text-primary">MOVEON · LOCAL ADMIN</b>
        <h1 className="font-headline text-2xl font-bold">Sign in to review listings</h1>
        <label>
          Admin name
          <input required name="name" pattern="[a-zA-Z0-9_\-]{2,32}" autoComplete="username" />
        </label>
        <label>
          Local code
          <input required name="password" type="password" autoComplete="off" />
        </label>
        <p>Use the temporary code printed by npm run dev:local. This login works only on this computer.</p>
        {error && <p role="alert">{error}</p>}
        <button className="solid" disabled={busy}>
          Sign in
        </button>
      </form>
    </main>
  );
}

const labels: Record<string, string> = {
  under_review: 'Start review',
  approved: 'Approve',
  rejected: 'Reject',
  more_info_required: 'Request more information',
  published: 'Publish',
  inactive: 'Deactivate',
  archived: 'Archive',
};
const statuses = ['submitted', ...Object.keys(labels)];
type Save = (action: string, extra?: Record<string, unknown>) => void;
interface PreviewData {
  id: string;
  reference: string;
  title: string;
  category: string;
  city: string;
  summary: string;
  description: string;
  dimensions: string;
  condition: string;
  equipment: string[];
  power_sources: string[];
  water: string;
  electrical: string;
  event_use: boolean;
  business_use: boolean;
  availability: string;
  available_from: string;
  deposit_paise: number;
  photos: { id: string; url: string; cover: boolean }[];
  prices: { period: string; quoteRequired: boolean; customerPaise: number | null }[];
}

function Pricing({ detail, save }: { detail: Detail; save: Save }) {
  const [pricingReason, setPricingReason] = useState('');
  const [rates, setRates] = useState(() =>
    detail.rates.map((r) => {
      const type = r.commission_type || detail.defaults?.[r.period + 'Rule'] || 'percent';
      const commission =
        r.commission_value == null
          ? detail.defaults?.[r.period] || ''
          : String(Number(r.commission_value) / (type === 'fixed' ? 100 : 1));
      const price = calculatePrice(Number(r.owner_paise), type, commission);
      return {
        period: r.period,
        type,
        commission,
        quote: r.needs_recheck ? r.owner_paise == null : r.quote_required,
        override:
          !r.needs_recheck && r.customer_paise != null && Number(r.customer_paise) !== price?.calculated
            ? String(Number(r.customer_paise) / 100)
            : '',
      };
    }),
  );
  const allowed = ['approved', 'inactive', 'published'].includes(detail.listing.status);
  return (
    <section className="rq-box">
      <h2>Rental pricing</h2>
      <p>Commission is added to the owner rate. Enter an override only to change the final customer price.</p>
      {rates.map((r, i) => {
        const orig = detail.rates[i];
        const update = (change: Partial<typeof r>) =>
          setRates(rates.map((v, j) => (i === j ? { ...v, ...change } : v)));
        const price = calculatePrice(Number(orig.owner_paise), r.type, r.commission, r.override);
        return (
          <div key={r.period} className="rq-price">
            <div>
              <b>{human(r.period)} · Owner rate</b>
              <h2>{money(orig.owner_paise)}</h2>
              {orig.needs_recheck && (
                <strong>
                  Recheck required
                  {orig.customer_paise != null
                    ? ' · Current customer price ₹' + Number(orig.customer_paise) / 100
                    : ''}
                </strong>
              )}
            </div>
            <div>
              <b>Commission</b>
              <div className="flex gap-2">
                <select
                  aria-label={r.period + ' commission type'}
                  value={r.type}
                  disabled={r.quote}
                  onChange={(e) => update({ type: e.target.value })}
                >
                  <option value="percent">%</option>
                  <option value="fixed">₹</option>
                </select>
                <input
                  aria-label={r.period + ' commission'}
                  disabled={r.quote}
                  inputMode="decimal"
                  value={r.commission}
                  onChange={(e) => update({ commission: e.target.value })}
                />
              </div>
            </div>
            <div>
              <b>Customer price</b>
              <h2>{r.quote ? 'Quote' : price ? money(price.final) : '—'}</h2>
              {!r.quote && price && r.override && <small>Calculated {money(price.calculated)}</small>}
            </div>
            <div>
              <label>
                Override (₹)
                <input
                  disabled={r.quote}
                  placeholder="Optional"
                  inputMode="decimal"
                  value={r.override}
                  onChange={(e) => update({ override: e.target.value })}
                />
              </label>
              {r.period === 'event' && (
                <label>
                  <input
                    type="checkbox"
                    checked={r.quote}
                    disabled={orig.owner_paise == null}
                    onChange={(e) => update({ quote: e.target.checked })}
                  />{' '}
                  Quote required
                </label>
              )}
            </div>
          </div>
        );
      })}
      {allowed ? (
        <>
          <label className="block">
            Pricing reason
            <input value={pricingReason} onChange={(e) => setPricingReason(e.target.value)} required />
          </label>
          <button
            disabled={!pricingReason.trim()}
            className="solid"
            onClick={() => save('price', { rates, reason: pricingReason })}
          >
            Save pricing
          </button>
        </>
      ) : (
        <p>Pricing is available after approval.</p>
      )}
    </section>
  );
}
function Facts({ data }: { data: object }) {
  return (
    <dl className="grid sm:grid-cols-2 gap-3 mt-3">
      {Object.entries(data)
        .filter(
          ([k, v]) =>
            v != null &&
            ![
              'id',
              'owner_id',
              'respondent_id',
              'idempotency_key',
              'revision',
              'reference',
              'submitted_at',
              'status',
            ].includes(k),
        )
        .map(([k, v]) => (
          <div key={k}>
            <dt>{human(k.replace('_paise', ''))}</dt>
            <dd>
              {k.endsWith('_paise')
                ? money(Number(v))
                : Array.isArray(v)
                  ? v.map(human).join(', ') || 'None'
                  : typeof v === 'boolean'
                    ? v
                      ? 'Yes'
                      : 'No'
                    : String(v)}
            </dd>
          </div>
        ))}
    </dl>
  );
}
function RequestDetail({ d, save, fail }: { d: Detail; save: Save; fail: (message: string) => void }) {
  const [tab, setTab] = useState('Details');
  const [reason, setReason] = useState('');
  const [photos, setPhotos] = useState<string[]>(d.files.filter((f) => f.approved_by).map((f) => f.id));
  const [note, setNote] = useState('');
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const l = d.listing;
  const documents = d.files.filter((f) => f.kind === 'document');
  const photoFiles = d.files.filter((f) => f.kind === 'photo');
  function reorderPhoto(from: number, to: number) {
    const ids = photoFiles.map((x) => x.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    save('photo_order', { order: ids });
  }
  async function togglePreview() {
    if (preview) return setPreview(null);
    try {
      setPreview(await admin<PreviewData>('requests/' + l.id + '/preview'));
    } catch (e) {
      fail((e as Error).message);
    }
  }
  async function open(id: string) {
    const win = window.open('about:blank', '_blank');
    if (!win) return fail('Allow popups to view documents.');
    win.opener = null;
    try {
      win.location.replace((await admin<{ url: string }>('links/' + id, {})).url);
    } catch (e) {
      win.close();
      fail((e as Error).message);
    }
  }
  return (
    <>
      <RequestAccess key={l.revision} detail={d} save={save} />
      <div className="flex flex-wrap gap-2 my-4">
        {['Details', 'Pricing', 'Notes & history', 'Edit details'].map((v) => (
          <button key={v} className={tab === v ? 'solid' : ''} onClick={() => setTab(v)}>
            {v}
          </button>
        ))}
        <button type="button" className={preview ? 'solid' : ''} onClick={togglePreview}>
          {preview ? 'Hide public preview' : 'Preview public listing'}
        </button>
      </div>
      {preview && (
        <section className="rq-box mb-4 border-2 border-primary" aria-label="Public listing preview">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
            <div>
              <span className="rq-chip">{human(preview.category)}</span>{' '}
              <span className="rq-chip">{preview.city}</span>
              <h2 className="mt-2">{preview.title}</h2>
            </div>
            <small>Public preview · Owner identity, contact details, documents and internal pricing stay hidden</small>
          </div>
          {preview.photos.length > 0 && (
            <div className="grid sm:grid-cols-3 gap-3 mb-3">
              {preview.photos.map((p) => (
                <img key={p.id} className="w-full aspect-video object-cover rounded-lg" src={p.url} alt="" />
              ))}
            </div>
          )}
          <p className="font-medium mb-2">{preview.summary}</p>
          <p className="text-sm mb-3">{preview.description}</p>
          <div className="grid sm:grid-cols-3 gap-3 text-sm mb-3">
            {preview.prices.map((p) => (
              <div key={p.period} className="p-2 rounded bg-surface-low">
                <b>{human(p.period)}</b>
                <div>{p.quoteRequired ? 'Quote on request' : p.customerPaise != null ? money(p.customerPaise) : 'Not set'}</div>
              </div>
            ))}
          </div>
          <p className="text-sm">
            Dimensions: {preview.dimensions} · Condition: {human(preview.condition)} · Refundable deposit:{' '}
            {money(preview.deposit_paise)}
          </p>
        </section>
      )}
      <div className="grid gap-4">
        {tab === 'Details' && (
          <>
            <section className="rq-box">
              <h2>Vehicle photos</h2>
              {l.review_required && (
                <button onClick={() => save('recheck')}>
                  Confirm ownership, category and documents rechecked
                </button>
              )}
              <p>
                Check photos and public text for personal information before publishing. Only selected photos
                will be published.
              </p>
              <div className="grid sm:grid-cols-3 gap-4 mt-3">
                {photoFiles.map((f, i) => (
                  <div key={f.id}>
                    <a href={'/api/admin/photos/' + f.id} target="_blank" rel="noreferrer">
                      <img
                        className="w-full aspect-video object-cover rounded-lg mb-2"
                        src={'/api/admin/photos/' + f.id}
                        alt={f.display_name}
                      />
                    </a>
                    <label>
                      <input
                        type="checkbox"
                        checked={photos.includes(f.id)}
                        disabled={['published', 'archived'].includes(l.status)}
                        onChange={(e) =>
                          setPhotos(e.target.checked ? [...photos, f.id] : photos.filter((id) => id !== f.id))
                        }
                      />{' '}
                      Approve photo {f.cover ? '· Cover' : ''}
                    </label>
                    {l.status !== 'archived' && (
                      <span className="inline-flex gap-1 ml-2">
                        {i > 0 && (
                          <button type="button" aria-label="Move photo up" onClick={() => reorderPhoto(i, i - 1)}>
                            ↑
                          </button>
                        )}
                        {i < photoFiles.length - 1 && (
                          <button type="button" aria-label="Move photo down" onClick={() => reorderPhoto(i, i + 1)}>
                            ↓
                          </button>
                        )}
                        {!f.cover && (
                          <button
                            type="button"
                            onClick={() =>
                              save('photo_order', {
                                order: [f.id, ...photoFiles.filter((x) => x.id !== f.id).map((x) => x.id)],
                              })
                            }
                          >
                            Move to cover
                          </button>
                        )}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
            <div className="grid lg:grid-cols-2 gap-4">
              <section className="rq-box">
                <h2>Owner</h2>
                <Facts data={d.owner} />
                {d.matches.map((m) => (
                  <div className="bg-accent-container p-3 rounded-lg mt-4" key={m.id}>
                    <b>Possible existing owner</b>
                    <p>
                      {m.full_name} · {m.mobile} · {m.email}
                    </p>
                    <button
                      onClick={() => {
                        if (confirm('Link this request to ' + m.full_name + '?'))
                          save('link', { owner: m.id });
                      }}
                    >
                      Link owner
                    </button>
                  </div>
                ))}
              </section>
              <section className="rq-box">
                <h2>Verification documents</h2>
                <p>Private links expire after five minutes. Each view is recorded.</p>
                {documents.map((f) => (
                  <button className="my-2" key={f.id} onClick={() => open(f.id)}>
                    {human(f.document_type)} · {f.display_name} ↗ {f.expiry?.slice(0, 10)}{' '}
                    {f.expiry && new Date(f.expiry) < new Date() ? 'Expired' : ''}
                  </button>
                ))}
                <h3>Missing · optional at submission</h3>
                <p>
                  {documentTypes
                    .filter((t) => t !== 'other' && !documents.some((f) => f.document_type === t))
                    .map(human)
                    .join(' · ') || 'None'}
                </p>
              </section>
            </div>
            <section className="rq-box">
              <h2>Vehicle details</h2>
              <Facts data={l} />
            </section>
          </>
        )}
        {tab === 'Pricing' && <Pricing key={l.revision} detail={d} save={save} />}
        {tab === 'Edit details' && (
          <form
            className="rq-box grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              save('edit', Object.fromEntries(new FormData(e.currentTarget)));
            }}
          >
            <h2>Public details</h2>
            <p>Keep owner contact details, registration and exact address private.</p>
            {(['title', 'summary', 'description'] as const).map((k) => (
              <label key={k}>
                {human(k)}
                <textarea required name={k} defaultValue={l[k]} />
              </label>
            ))}
            <button className="solid">Save details</button>
          </form>
        )}
        {tab === 'Notes & history' && (
          <section className="rq-box">
            <h2>Internal notes</h2>
            <textarea aria-label="Internal note" value={note} onChange={(e) => setNote(e.target.value)} />
            <button
              onClick={() => {
                save('note', { note });
                setNote('');
              }}
            >
              Add note
            </button>
            {d.notes.map((n, i) => (
              <p key={i}>
                {n.admin_id} · {n.note}
              </p>
            ))}
            <h3>Full history</h3>
            {d.history.map((h, i) => (
              <div key={i} className="py-3 border-t">
                <b>{human(h.action)}</b> · {h.admin_id || 'Owner'} ·{' '}
                {new Date(h.time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                <p>{h.note}</p>
              </div>
            ))}
          </section>
        )}
      </div>
      {d.transitions.length > 0 && (
        <div className="rq-actions">
          {d.transitions.includes('rejected') && (
            <input
              aria-label="Decision reason"
              placeholder="Reason required for rejection or more information"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
          {d.transitions.map((action) => (
            <button
              key={action}
              className={['approved', 'published', 'under_review'].includes(action) ? 'solid' : ''}
              onClick={() => {
                if (!['archived', 'inactive'].includes(action) || confirm(labels[action] + ' this vehicle?'))
                  save(action, {
                    photos,
                    reason: ['rejected', 'more_info_required'].includes(action) ? reason : '',
                  });
              }}
            >
              {labels[action]}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
export function AdminRequests({ initialId }: { initialId?: string } = {}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(0);
  const [cities, setCities] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [messages, setMessages] = useState<{ id: string; listing_id: string; read_at: string }[]>([]);
  const [filters, setFilters] = useState({ status: '', city: '', category: '' });
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<Detail>();
  const [notice, setNotice] = useState('');
  const url = 'ops/fleet?' + new URLSearchParams({ ...filters, search, page: String(page) });
  type Result = { count: number; rows: Row[]; choices: Record<string, { id: string }[]> };
  async function load(id?: string, body?: object) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = id ? await admin<Detail>('requests/' + id, body) : undefined;
      if (id && result)
        for (const m of messages.filter((v) => v.listing_id === id && !v.read_at))
          await admin('read/' + m.id, {});
      setDetail(result);
      const resultPage = await admin<Result>(url);
      setRows(resultPage.rows);
      setCount(resultPage.count);
      setMessages(await admin<typeof messages>('notifications'));
      if (body && result?.editToken) window.scrollTo(0, 0);
      if (body) setNotice('Saved');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    let live = true;
    Promise.all([
      admin<Result>(url),
      admin<typeof messages>('notifications'),
      initialId ? admin<Detail>('requests/' + initialId) : undefined,
    ])
      .then(([list, notes, initial]) => {
        if (live) {
          setDetail(initial);
          setRows(list.rows);
          setCount(list.count);
          setCities(list.choices.city.map((c) => c.id));
          setCategories(list.choices.category.map((c) => c.id));
          setMessages(notes);
        }
      })
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [initialId, url]);
  const shown = rows;
  const unread = messages.filter((m) => !m.read_at);
  return (
    <fieldset className="requests min-w-0" disabled={busy}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {detail ? (
          <button onClick={() => load()}>← All requests</button>
        ) : (
          <h2>
            Listing requests <span className="rq-chip">{unread.length} new</span>
          </h2>
        )}
        <div>
          {busy ? 'Loading…' : notice} <button onClick={() => load(detail?.listing.id)}>Reload</button>
        </div>
      </div>
      {error && (
        <p className="sticky top-0 bg-white p-3 z-10" role="alert">
          {error} <button onClick={() => load(detail?.listing.id)}>Reload request</button>
        </p>
      )}
      {detail ? (
        <>
          <h2 className="mt-5">
            {detail.listing.title} <span className="rq-chip">{human(detail.listing.status)}</span>
          </h2>
          <p>
            {detail.listing.reference} · {detail.listing.city}
          </p>
          <RequestDetail
            key={detail.listing.id}
            d={detail}
            fail={setError}
            save={(action, fields) =>
              load(detail.listing.id, { action, revision: detail.listing.revision, ...fields })
            }
          />
        </>
      ) : (
        <>
          <div className="rq-box mt-5">
            <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-3 mb-5">
              <label className="xl:col-span-2">
                Search
                <input
                  placeholder="Vehicle, owner or reference"
                  value={search}
                  onChange={(e) => {
                    setPage(0);
                    setSearch(e.target.value);
                  }}
                />
              </label>
              {(['status', 'city', 'category'] as const).map((k) => (
                <label key={k}>
                  {human(k)}
                  <select
                    value={filters[k]}
                    onChange={(e) => {
                      setPage(0);
                      setFilters({ ...filters, [k]: e.target.value });
                    }}
                  >
                    <option value="">All</option>
                    {(k === 'status' ? statuses : k === 'city' ? cities : categories).map((v) => (
                      <option key={v} value={v}>
                        {human(v)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <p>{count} requests · Newest first</p>
            {shown.map((r) => (
              <div key={r.id} className="rq-row">
                <div className="flex items-center gap-3">
                  {r.photo && (
                    <img
                      className="rounded-lg object-cover w-20 h-16"
                      src={'/api/admin/photos/' + r.photo}
                      alt=""
                    />
                  )}
                  <div>
                    <b>{r.title}</b>
                    <p>
                      {r.reference} · {human(r.category)}
                    </p>
                  </div>
                </div>
                <div>
                  {r.full_name}
                  <p>
                    {r.city} ·{' '}
                    {new Date(r.submitted_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}
                  </p>
                </div>
                <span className="rq-chip">
                  {unread.some((m) => m.listing_id === r.id) ? '● ' : ''}
                  {human(r.status)}
                </span>
                <button onClick={() => load(r.id)}>Open request →</button>
              </div>
            ))}
            {count > 15 && (
              <div className="flex gap-2">
                <button disabled={!page} onClick={() => setPage(page - 1)}>
                  Previous
                </button>
                <button disabled={15 * (page + 1) >= count} onClick={() => setPage(page + 1)}>
                  Next
                </button>
              </div>
            )}
            {!busy && !shown.length && <p>No matching listing requests.</p>}
          </div>
        </>
      )}
    </fieldset>
  );
}
