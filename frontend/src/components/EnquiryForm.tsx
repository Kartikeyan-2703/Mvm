import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { enquiry, type Source } from '../../../shared/enquiries';
import { post, challenge, localListing } from '../services/listingApi';
import { Link } from 'react-router-dom';

export function EnquiryForm({
  source,
  children,
  className,
  context = {},
  id,
  label,
}: {
  source: Source;
  children: ReactNode;
  className: string;
  context?: Record<string, string>;
  id?: string;
  label: string;
}) {
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');
  const [busy, setBusy] = useState(false);
  const last = useRef({ payload: '', key: '' });
  const running = useRef(false);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (running.current) return;
    if (!localListing) {
      setError('Online enquiries are unavailable. Nothing was sent.');
      return;
    }
    const result = enquiry({ ...Object.fromEntries(new FormData(e.currentTarget)), ...context, source });
    if ('error' in result) {
      setError(result.error);
      return;
    }
    const payload = JSON.stringify(result.data);
    if (last.current.payload !== payload) last.current = { payload, key: crypto.randomUUID() };
    running.current = true;
    setBusy(true);
    setError('');
    try {
      const turnstile = await challenge('customer_enquiry');
      const reply = await post<{ reference: string }>(
        'enquiries',
        { data: result.data, turnstile },
        undefined,
        last.current.key,
      );
      if (!/^MOV-ENQ-([A-F0-9]{32}|\d{6,})$/.test(reply.reference))
        throw Error('Unable to confirm receipt. Retry with the same details.');
      setReceipt(reply.reference);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to confirm receipt. Please retry.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  if (localListing && receipt)
    return (
      <div role="status" className="bg-surface-low border border-outline-variant p-5 rounded-xl">
        <h3 className="font-headline text-primary">Enquiry saved locally</h3>
        <p className="my-2 break-all font-mono text-sm">{receipt}</p>
        <p>Your request is in the local admin inbox. No booking has been made.</p>
        <button
          type="button"
          className="text-primary font-bold mt-4"
          onClick={() => {
            setReceipt('');
            last.current = { payload: '', key: '' };
          }}
        >
          New enquiry
        </button>
      </div>
    );
  return (
    <form id={id} className={className} onSubmit={send} aria-busy={busy}>
      {children}
      {source === 'event' && (
        <label>
          Event end date
          <input className="block w-full rounded-xl border-outline-variant" type="date" name="end" required />
        </label>
      )}
      {source !== 'contact' && (
        <label>
          Email (optional)
          <input className="block w-full rounded-xl border-outline-variant" type="email" name="email" />
        </label>
      )}
      <label className="col-span-full flex gap-2 items-center text-sm">
        <input type="checkbox" required name="consent" value="yes" className="rounded text-primary" />I agree
        to be contacted about this enquiry.
      </label>
      <div className="col-span-full flex flex-col gap-3">
        <p className="text-label-sm text-on-surface-variant">
          {localListing
            ? 'Local preview. Use sample contact details. '
            : 'Online enquiries are currently unavailable. '}
          We use your details to respond to this enquiry.{' '}
          <Link to="/policies#privacy" target="_blank" className="underline">
            Privacy notice
          </Link>
        </p>
        {error && (
          <p role="alert" className="bg-error-container text-on-error-container p-3 rounded-lg">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || !localListing}
          className="w-full px-5 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover disabled:opacity-60"
        >
          {busy ? 'Saving…' : label}
        </button>
      </div>
    </form>
  );
}
