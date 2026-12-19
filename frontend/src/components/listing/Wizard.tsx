import { useDirectory } from '../../services/directory';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { POPULAR_CITIES } from '../../../../shared/citiesData';
import { listingService, type Correction } from '../../services/listingService';
import { unavailable } from '../../services/listingApi';
import { validateSubmission } from '../../../../shared/listingValidation';
import { answersWithDefaults, headings, normalize, sections, steps, type Answers } from './model';
import { ListingIcon } from './ListingIcon';
import { Fields } from './Fields';
import { Uploads } from './Uploads';
import { Review } from './Review';
import { metadata, useAttachments, type Attachment } from './attachments';

const stepIcons = ['person', 'truck', 'tools', 'calendar', 'photo', 'shield'] as const;
const contactFields = ['owner.full_name', 'owner.mobile', 'owner.whatsapp', 'owner.email'];

const storageKey = 'moveon.listing.v1';
function readDraft(): Answers {
  try {
    const draft = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    return Object.fromEntries(
      Object.entries(draft).filter(
        ([k, v]) =>
          !k.startsWith('consents.') &&
          (typeof v === 'string' || (Array.isArray(v) && v.every((x) => typeof x === 'string'))),
      ),
    ) as Answers;
  } catch {
    return {};
  }
}
const fallback = POPULAR_CITIES.filter((c) => c.state === 'Tamil Nadu')
  .map((c) => c.name)
  .concat(['Trichy', 'Tiruchirappalli']);

export function Wizard({
  edit,
  initialFiles,
  initialAnswers,
  adminDraft,
}: {
  edit?: Correction;
  initialFiles?: Attachment[];
  initialAnswers?: Answers;
  adminDraft?: { id: string; revision: number; save: (answers: Answers) => Promise<void> };
}) {
  const [raw, setRaw] = useState(() => initialAnswers ?? readDraft());
  const [currentYear] = useState(() => new Date().getFullYear());
  const [saved, setSaved] = useState(true);
  const [step, setStep] = useState(0);
  const [editing, setEditing] = useState(false);
  const [attempt, setAttempt] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState('');
  const [cities, setCities] = useState(fallback);
  const [cityError, setCityError] = useState(false);
  const [retry, setRetry] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const sending = useRef(false);
  const key = useRef('');
  const dir = useDirectory();
  const options = dir?.options.filter((o) => o.visible !== 'no');
  const categories = options?.filter((o) => o.group === 'category').map((o) => o.name);
  const equipment = options?.filter((o) => o.group !== 'category').map((o) => o.name);
  const managed = dir?.cities || [];
  const available = [...new Set([...cities, ...managed.map((c) => c.name)])].filter(
    (name) => !managed.some((c) => c.name === name && (!c.active || c.accepts === 'no')),
  );
  const states = [...new Set(['Tamil Nadu', ...managed.map((c) => c.state)])];
  const rules = {
    categories,
    equipment,
    minPhotos: dir?.minPhotos,
    maxPhotos: dir?.maxPhotos,
    maxBytes: dir ? dir.fileMB * 1048576 : undefined,
    supportedLocation: (city: string, state = 'Tamil Nadu') =>
      (!state || state === (managed.find((c) => c.name === city)?.state || 'Tamil Nadu')) &&
      available.some((c) => c.toLowerCase() === city.toLowerCase()),
    currentYear,
  };
  const files = useAttachments(initialFiles, dir ? dir.fileMB * 1048576 : undefined);
  const answers = answersWithDefaults(raw);
  const pages = sections(answers, available, categories, equipment, states);
  const fields = pages.map((p) => p.flatMap((s) => s.fields));
  const values = normalize(fields.flat(), answers);
  const payload = {
    ...values,
    photos: files.items.filter((f) => f.kind === 'photos').map(metadata),
    documents: files.items.filter((f) => f.kind === 'documents').map(metadata),
  };
  const validation = validateSubmission(payload, rules);
  const firstError = (i: number) =>
    Object.keys(validation).find(
      (k) =>
        fields[i].some((f) => f.path === k) ||
        (i === 3 && k === 'rates') ||
        (i === 4 && /^(photos|documents)/.test(k)) ||
        (i === 5 && k.startsWith('consents.')),
    );

  useEffect(() => {
    let live = true;
    listingService
      .cities()
      .then((list) => {
        if (live) setCities([...new Set([...fallback, ...list.map((c) => c.name)])].sort());
      })
      .catch(() => {
        if (live) setCityError(true);
      });
    return () => {
      live = false;
    };
  }, [retry]);

  function set(path: string, value: string | string[]) {
    const next = { ...raw, [path]: value };
    setRaw(next);
    setError('');
    // Files and consent decisions must be selected again after reload.
    if (adminDraft || edit || path.startsWith('consents.')) return;
    try {
      const draft = Object.fromEntries(Object.entries(next).filter(([k]) => !k.startsWith('consents.')));
      localStorage.setItem(storageKey, JSON.stringify(draft));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }
  function scroll(path?: string) {
    requestAnimationFrame(() => {
      const target = path ? form.current?.querySelector<HTMLElement>('[data-path="' + path + '"]') : null;
      const element = target ?? document.getElementById('listing');
      element?.scrollIntoView({ block: 'start' });
      if (target) target.querySelector<HTMLElement>('input,select,textarea')?.focus({ preventScroll: true });
      else element?.focus({ preventScroll: true });
    });
  }
  function go(index: number, edit = false) {
    setStep(index);
    setEditing(edit);
    setAttempt(false);
    setError('');
    scroll();
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    const invalid = step === 5 ? steps.findIndex((_, i) => firstError(i)) : firstError(step) ? step : -1;
    if (invalid >= 0) {
      setStep(invalid);
      setAttempt(true);
      scroll(firstError(invalid));
      return;
    }
    if (step >= 4 && files.items.some((i) => !i.uploadId)) {
      setStep(4);
      setAttempt(true);
      scroll();
      return;
    }
    if (step < 5) {
      go(editing ? 5 : step + 1);
      return;
    }
    sending.current = true;
    setBusy(true);
    try {
      key.current ||= crypto.randomUUID();
      const result = await listingService.submit(
        payload,
        key.current,
        await files.session(),
        edit,
        adminDraft,
      );
      try {
        if (!edit && !adminDraft) localStorage.removeItem(storageKey);
        setSaved(true);
      } catch {
        setSaved(false);
      }
      setReference(result);
      files.clear();
      setRaw({});
      scroll();
    } catch (err) {
      setError(err instanceof Error ? err.message : unavailable);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  const title = !edit && step === 0 ? 'Owner Information' : steps[step];
  const visibleSections = pages[step];
  const [contact, ...address] = visibleSections;
  const showOwner = !edit && step === 0;
  const props = { correcting: !!edit, answers, set, errors: attempt ? validation : {} };
  return (
    <div id="listing" tabIndex={-1}>
      {import.meta.env.DEV && reference ? (
        <div className="lv-success">
          <div className="lv-tick">✓</div>
          <span className="lv-kicker">Local development</span>
          <h2>Vehicle submitted for review</h2>
          <p role="status">Your details and files were saved on this computer. Your reference is</p>
          <strong>{reference}</strong>
          {!saved && (
            <p role="alert">
              Could not clear your draft. Clear this site’s storage before sharing your device.
            </p>
          )}
          <p>This local request is private. It has not been sent to the live Moveon team or published.</p>
          <Link to="/" className="lv-primary">
            Back to home
          </Link>
        </div>
      ) : (
        <>
          {adminDraft && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await adminDraft.save(
                    Object.fromEntries(Object.entries(raw).filter(([k]) => !k.startsWith('consents.'))),
                  );
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Save answers and exit · Reattach files on return
            </button>
          )}
          <div className="lv-progress">
            <div aria-live="polite">
              <span>
                Step {step + 1} of {steps.length} · {title}
              </span>
              <span>{Math.round(((step + 1) / steps.length) * 100)}%</span>
            </div>
            <ol aria-label="Registration steps">
              {steps.map((name, i) => (
                <li key={name} aria-current={step === i ? 'step' : undefined}>
                  <button
                    type="button"
                    disabled={busy || (!edit && i >= step)}
                    onClick={() => go(i)}
                    aria-label={name}
                    title={name}
                  >
                    {name}
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <form noValidate ref={form} onSubmit={submit}>
            {edit ? (
              <h2>{headings[step]}</h2>
            ) : (
              <div className="lv-step-title">
                <span className="lv-icon">
                  <ListingIcon name={stepIcons[step]} />
                </span>
                <div>
                  <h2>{title}</h2>
                  <p>{showOwner ? 'Tell us about yourself to get started.' : headings[step]}</p>
                </div>
              </div>
            )}
            {edit && (
              <p className="lv-notice" role="status">
                You can correct your rental rates. Deposits, taxes and other charges are locked.
              </p>
            )}
            {!edit && (
              <small className="lv-local">
                Local preview · Use sample data only. Submissions stay on this computer.{' '}
                {step !== 4 && '* Required fields'}
              </small>
            )}
            {edit && step !== 4 && <p className="lv-muted">* Required fields</p>}
            {cityError && (step === 0 || step === 3) && (
              <p>
                Showing saved cities only.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setCityError(false);
                    setRetry((n) => n + 1);
                  }}
                >
                  Retry city list
                </button>
              </p>
            )}
            <fieldset disabled={busy}>
              {showOwner ? (
                <>
                  <Fields
                    sections={[
                      { ...contact, fields: contact.fields.filter((f) => contactFields.includes(f.path)) },
                    ]}
                    {...props}
                  />
                  <aside className="lv-verification">
                    <ListingIcon name="shield" />
                    <div>
                      <strong>Admin Verification Notice:</strong> All submitted listings require Moveon admin
                      verification of ownership and equipment before publication.
                    </div>
                  </aside>
                  <Fields
                    sections={[
                      {
                        title: 'Owner details',
                        fields: contact.fields.filter((f) => !contactFields.includes(f.path)),
                      },
                      ...address,
                    ]}
                    {...props}
                  />
                </>
              ) : (
                <Fields sections={visibleSections} {...props} />
              )}
              {step === 4 && (
                <Uploads
                  files={files}
                  minPhotos={dir?.minPhotos}
                  maxPhotos={dir?.maxPhotos}
                  maxMB={dir?.fileMB}
                  errors={validation}
                  attempted={attempt}
                />
              )}
              {step === 5 && (
                <Review
                  {...props}
                  pages={pages}
                  items={files.items}
                  values={values}
                  edit={(i) => go(i, true)}
                />
              )}
            </fieldset>
            {attempt && firstError(step) && (
              <p role="alert" className="lv-error">
                Please check the highlighted fields above.
              </p>
            )}
            {attempt && step === 4 && files.items.some((i) => !i.uploadId) && (
              <p role="alert" className="lv-error">
                Finish all uploads or remove unsuccessful files before continuing.
              </p>
            )}
            {error && (
              <p role="alert" className="lv-error">
                {error}
              </p>
            )}
            <div className="lv-buttons">
              {step > 0 && (
                <button disabled={busy} type="button" onClick={() => go(step - 1)}>
                  Back
                </button>
              )}
              <button disabled={busy} className="lv-primary" type="submit">
                {busy
                  ? 'Submitting…'
                  : step === 5
                    ? edit
                      ? 'Resubmit for review'
                      : 'Submit Vehicle for Verification'
                    : editing
                      ? 'Return to review'
                      : step === 4
                        ? 'Review listing'
                        : edit
                          ? 'Continue'
                          : 'Next Step'}{' '}
                <span aria-hidden="true">→</span>
              </button>
            </div>
            <p className="lv-muted">
              {edit
                ? 'Changes stay private to this tab until you resubmit.'
                : saved
                  ? 'Answers saved in this browser only. Files and consents are not saved.'
                  : 'Browser storage unavailable. Refreshing may lose your answers.'}
            </p>
          </form>
        </>
      )}
    </div>
  );
}
