import { useRef, useState } from 'react';
import {
  NOTIFICATION_TYPES,
  choices,
  fieldLabel,
  forms,
  permissions,
  type Item,
  type ResponseData,
} from '../services/operations';
import { human } from '../services/admin';
import { today } from '../../../shared/enquiries';

const dates = [
  'start',
  'end',
  'date',
  'follow_up',
  'dueDate',
  'refundDue',
  'effective',
  'from',
  'to',
  'requestedFrom',
  'requestedTo',
  'window',
];
function encode(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(Error('Unable to read file.'));
    reader.readAsDataURL(file);
  });
}
type Props = {
  section: string;
  action: string;
  row?: Partial<Item>;
  options: ResponseData['choices'];
  canFinance?: boolean;
  fileMB?: number;
  save: (b: Record<string, unknown>) => Promise<void>;
  cancel: () => void;
};
const defaultStaffRights = ['vehicles', 'enquiries', 'owners', 'customers', 'bookings', 'calendar', 'approve', 'active'];
const financeOnlyBookingFields = ['quotedOwner', 'quotedPrice', 'advance', 'dueDate', 'tax', 'fee', 'ownerFee', 'refundDue'];
export function OperationForm({ section, action, row, options, canFinance = true, fileMB = 10, save, cancel }: Props) {
  const maxFileMB = Math.min(10, Math.max(1, Number(fileMB || 10)));
  const maxFileBytes = maxFileMB * 1048576;
  const [kind, setKind] = useState(action === 'settle' ? String(row?.kind) : 'advance');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rules, setRules] = useState<Record<string, { recipients?: string; template?: string }>>(() => {
    const raw = row?.notificationRules;
    return raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, { recipients?: string; template?: string }>)
      : {};
  });
  const lock = useRef(false);
  const key = useRef(crypto.randomUUID());
  const fields = forms[action] || forms[section];
  const finance = section === 'finance';
  const payment = [
    'advance',
    'balance',
    'additional',
    'deposit',
    'payout',
    'owner_remittance',
    'cancellation_settlement',
    'refund',
    'deposit_refund',
  ].includes(kind);
  const hidden: Record<string, boolean> = finance
    ? {
        holder: kind !== 'deposit',
        status: !payment || kind.includes('refund') || ['owner_remittance','cancellation_settlement'].includes(kind),
        collector: !['advance','balance','additional','refund'].includes(kind),
        original: !kind.includes('refund') && kind !== 'reversal',
        ownerShare: kind !== 'discount',
        beneficiary: !['charge', 'deduction'].includes(kind),
        type: !['charge', 'deduction'].includes(kind),
        payer: !payment && !['charge', 'deduction'].includes(kind),
        recipient: !payment,
        method: !payment,
        transaction: !payment,
        amount: kind === 'reversal',
      }
    : section === 'bookings' && !canFinance
      ? {
          ...Object.fromEntries(financeOnlyBookingFields.map((k) => [k, true])),
          ...(action === 'confirm' || action === 'edit' ? { confirm: true } : {}),
        }
      : { name: section === 'staff' && !!row };
  return (
    <form
      className="rq-box"
      onSubmit={async (e) => {
        e.preventDefault();
        if (lock.current) return;
        lock.current = true;
        setBusy(true);
        setError('');
        try {
          const form = new FormData(e.currentTarget);
          const values: Record<string, unknown> = { key: key.current, action };
          if (section === 'settings') values.status = 'active';
          if (row) {
            values.revision = row.revision;
            if (action === 'convert') {
              values.enquiry_id = row.id;
              values.action = 'create';
            } else values.id = row.id;
          }
          if (action === 'settle' && row) {
            values.entry = row.id;
            values.entryRevision = row.revision;
            values.id = row.booking_id;
            values.revision = row.bookingRevision;
          }
          for (const [k, v] of form) {
            if (typeof v === 'string')
              values[k] = v === '__checked__' && (section === 'staff' || k === 'confirm' || k === 'exempt') ? true : v;
            else if (v.size) {
              if (v.size > maxFileBytes) throw Error('Maximum file size is ' + maxFileMB + ' MB.');
              values.file = await encode(v);
              values.mime = v.type;
            }
          }
          if (section === 'settings') values.notificationRules = JSON.stringify(rules);
          await save(values);
        } catch (err) {
          setError((err as Error).message);
        } finally {
          lock.current = false;
          setBusy(false);
        }
      }}
    >
      <h2>
        {human(action)} · {human(section)}
      </h2>
      {section === 'settings' && (
        <p>
          Enter commission as a percentage of owner rate or a fixed amount in INR. Local email is logged only.
          Separate recipients with commas. Template fields are {'{reference}, {section}, {status}'}.
        </p>
      )}
      {section === 'content' && (
        <p>
          Use plain text. Enter FAQ items on separate lines as question | answer. For the homepage image,
          enter an existing path under /images/.
        </p>
      )}
      {finance && (
        <p>
          Record offline transactions in INR. A discount reduces commission by the amount left after the owner
          share. Commission adjustment moves an amount from owner share to Moveon (negative reduces commission
          and requires Super Admin confirmation). No money is transferred.
        </p>
      )}
      {action === 'create' && <p>Select a customer or enter a new name and phone.</p>}
      {action === 'confirm' && (
        <p>
          Uses the current verified rate. Partial weeks and months round up. Monthly units use the configured
          number of days. Enter quote fields only for custom quotes.
        </p>
      )}
      {action === 'dispute' && (
        <p>{row?.dispute ? 'Resolve the dispute' : 'Flag this booking as disputed'}</p>
      )}
      <fieldset disabled={busy} className="grid sm:grid-cols-2 gap-3 mt-4 min-w-0">
        {fields
          .split(' ')
          .filter((k) => !hidden[k])
          .map((k) => {
            const checkbox =
              (section === 'staff' && [...permissions, 'active', 'super'].includes(k)) ||
              k === 'confirm' ||
              k === 'exempt';
            const val = row?.[k];
            const initial = String(
              k === 'date'
                ? today()
                : finance
                  ? k === 'status' && kind === 'payout'
                    ? 'pending'
                    : ''
                  : k === 'advance'
                    ? val
                      ? Number(val) / 100
                      : ''
                    : (val ?? ''),
            );
            const list =
              k === 'status' && action === 'settle'
                ? kind === 'payout'
                  ? 'paid|processing|failed|on_hold'
                  : 'received|failed'
                : k === 'status' && finance
                  ? kind === 'payout'
                    ? 'pending|processing|paid|failed|on_hold'
                    : 'received|pending|failed'
                  : choices(section, k);
            const originals =
              k === 'original' && Array.isArray(row?.entries)
                ? row.entries
                    .filter((e: Item) => String(e.status) === 'received')
                    .map((e: Item) => ({
                      id: e.id,
                      label: String(e.reference) + ' · ' + String(e.kind) + ' · ₹' + Number(e.amount) / 100,
                    }))
                : null;
            const rawOpts =
              originals ||
              options[k] ||
              list
                ?.split('|')
                .filter((v) => v !== 'converted')
                .map((id) => ({ id, label: k === 'state' ? id : human(id) }));
            const opts =
              rawOpts && val && !rawOpts.some((o) => String(o.id) === String(val))
                ? [...rawOpts, { id: String(val), label: String(val) }]
                : rawOpts;
            return (
              <label className="min-w-0" key={k}>
                {checkbox && (
                  <input
                    type="checkbox"
                    name={k}
                    value="__checked__"
                    defaultChecked={
                      !!val ||
                      row?.permissions?.includes(k) ||
                      (!row && section === 'staff' && defaultStaffRights.includes(k))
                    }
                  />
                )}{' '}
                {k === 'file' ? fieldLabel(k) + ' (' + maxFileMB + ' MB max)' : fieldLabel(k)}
                {!checkbox &&
                  (opts ? (
                    <select
                      key={k === 'status' ? kind : k}
                      name={k}
                      defaultValue={initial}
                      onChange={(e) => {
                        if (k === 'kind') setKind(e.target.value);
                      }}
                    >
                      {(options[k] || section === 'settings' || k === 'collector') && <option value="">Select…</option>}
                      {opts.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : k === 'file' ? (
                    <input type="file" name={k} accept="image/jpeg,image/png,application/pdf" />
                  ) : ['text', 'description', 'notes', 'note', 'terms', 'reason', 'template'].includes(k) ? (
                    <textarea rows={3} name={k} defaultValue={initial} />
                  ) : (
                    <input
                      name={k}
                      defaultValue={initial}
                      type={
                        dates.includes(k)
                          ? 'date'
                          : ['time', 'expires'].includes(k)
                            ? 'datetime-local'
                            : k === 'email'
                              ? 'email'
                              : 'text'
                      }
                    />
                  ))}
              </label>
            );
          })}
      </fieldset>
      {section === 'settings' && (
        <details className="mt-4 border border-outline-variant rounded-xl p-3">
          <summary className="font-semibold cursor-pointer">
            Per-notification type templates and recipients (optional overrides)
          </summary>
          <p className="text-xs text-on-surface-variant mt-1 mb-3">
            Leave blank to use the default recipients and template above. Fields support {'{reference}'},{' '}
            {'{section}'}, and {'{status}'}.
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {NOTIFICATION_TYPES.map((nt) => {
              const current = rules[nt.key] || {};
              return (
                <div key={nt.key} className="p-3 rounded-lg bg-surface-low border border-outline-variant grid gap-2">
                  <strong className="text-sm">{nt.label}</strong>
                  <label className="text-xs">
                    Recipients (comma-separated)
                    <input
                      value={current.recipients || ''}
                      placeholder="Default recipients"
                      onChange={(e) =>
                        setRules({ ...rules, [nt.key]: { ...current, recipients: e.target.value } })
                      }
                    />
                  </label>
                  <label className="text-xs">
                    Template
                    <input
                      value={current.template || ''}
                      placeholder="Default template"
                      onChange={(e) =>
                        setRules({ ...rules, [nt.key]: { ...current, template: e.target.value } })
                      }
                    />
                  </label>
                </div>
              );
            })}
          </div>
        </details>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="mt-4 flex gap-3">
        <button className="solid" disabled={busy}>
          {busy ? 'Saving…' : section === 'content' ? 'Save draft' : 'Save'}
        </button>
        <button type="button" onClick={cancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}
