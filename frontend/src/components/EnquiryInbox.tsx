import { useState } from 'react';
import { admin, human } from '../services/admin';
import { enquiryStates } from '../../../shared/enquiries';

import type { Summary } from '../services/useInbox';
interface Entry extends Summary {
  details: Record<string, string>;
  revision: number;
  history: { admin_id: string; status: string; note: string; created_at: string }[];
}

export function EnquiryInbox({ items, refresh }: { items: Summary[]; refresh: () => void }) {
  const [entry, setEntry] = useState<Entry>();
  const [query, setQuery] = useState('');
  const [state, setState] = useState('');
  const [source, setSource] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const visible = items.filter(
    (r) =>
      (!state || state === r.status) &&
      (!source || source === r.source) &&
      [r.name, r.city, r.listing_title, r.reference]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  async function load(id: string, body?: object) {
    setBusy(true);
    setError('');
    try {
      setEntry(await admin<Entry>('enquiries/' + id, body));
      if (body) refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="requests break-words [overflow-wrap:anywhere]">
      <div className="flex items-center justify-between mb-4 gap-2">
        {entry ? (
          <button
            disabled={busy}
            onClick={() => {
              setEntry(undefined);
              setError('');
            }}
          >
            ← All enquiries
          </button>
        ) : (
          <h2>Enquiry inbox</h2>
        )}
        <button disabled={busy} onClick={() => (entry ? load(entry.id) : refresh())}>
          Refresh
        </button>
      </div>
      {busy && <p role="status">Loading…</p>}
      {error && <p role="alert">{error}</p>}
      {entry ? (
        <div className="grid lg:grid-cols-2 gap-5">
          <section className="rq-box">
            <span className="rq-chip">{human(entry.source)}</span>
            <h2 className="mt-4">{entry.listing_title || entry.details.topic || entry.details.eventType}</h2>
            <p>{entry.reference}</p>
            <p>{new Date(entry.created_at).toLocaleString()}</p>
            <dl className="mt-4">
              {Object.entries(entry.details)
                .filter(([k, v]) => v && !['source', 'listing'].includes(k))
                .map(([k, v]) => (
                  <div className="py-2 border-t" key={k}>
                    <dt>{human(k === 'eventType' ? 'event type' : k)}</dt>
                    <dd className="whitespace-pre-wrap">{v}</dd>
                  </div>
                ))}
            </dl>
          </section>
          <section className="rq-box">
            <h2>Follow-up</h2>
            <form
              key={entry.revision}
              onSubmit={(e) => {
                e.preventDefault();
                load(entry.id, {
                  revision: entry.revision,
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                });
              }}
            >
              <label>
                Status
                <select name="status" defaultValue={entry.status}>
                  {enquiryStates.map((s) => (
                    <option value={s} key={s}>
                      {human(s)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Internal note
                <textarea name="note" rows={4} maxLength={2000} />
              </label>
              <button disabled={busy} className="solid">
                Save update
              </button>
            </form>
            <h3>Activity</h3>
            {entry.history.map((h, i) => (
              <div key={i} className="border-t py-3">
                <b>{human(h.status)}</b>
                <p>
                  {h.admin_id} · {new Date(h.created_at).toLocaleString()}
                </p>
                {h.note}
              </div>
            ))}
          </section>
        </div>
      ) : (
        <section className="rq-box">
          <div className="grid sm:grid-cols-3 gap-3">
            <label>
              Search
              <input
                placeholder="Customer, city, vehicle or reference"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label>
              Status
              <select value={state} onChange={(e) => setState(e.target.value)}>
                <option value="">All</option>
                {enquiryStates.map((s) => (
                  <option key={s} value={s}>
                    {human(s)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Source
              <select value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="">All</option>
                {['contact', 'event', 'vehicle'].map((s) => (
                  <option key={s} value={s}>
                    {human(s)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!visible.length && <p role="status">No matching enquiries.</p>}
          {visible.map((r) => (
            <div key={r.id} className="rq-row">
              <div>
                <b>{r.name}</b>
                <p>{r.listing_title || r.city}</p>
                <p>{r.reference}</p>
              </div>
              <div>
                {human(r.source)}
                <p>{new Date(r.created_at).toLocaleString()}</p>
              </div>
              <span className="rq-chip">{human(r.status)}</span>
              <button disabled={busy} onClick={() => load(r.id)}>
                Open enquiry →
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
