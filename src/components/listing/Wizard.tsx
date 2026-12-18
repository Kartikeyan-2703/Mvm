import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { POPULAR_CITIES } from '../../data/citiesData';
import { listingService, type Correction } from '../../services/listingService';
import { unavailable } from '../../services/listingApi';
import { validateSubmission } from '../../../shared/listingValidation';
import { answersWithDefaults, headings, normalize, sections, steps, type Answers } from './model';
import { Fields } from './Fields';
import { Uploads } from './Uploads';
import { Review } from './Review';
import { metadata, useAttachments, type Attachment } from './attachments';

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
}: {
  edit?: Correction;
  initialFiles?: Attachment[];
  initialAnswers?: Answers;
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
  const rules = {
    supportedLocation: (city: string, state = 'Tamil Nadu') =>
      state === 'Tamil Nadu' && cities.some((c) => c.toLowerCase() === city.toLowerCase()),
    currentYear,
  };
  const files = useAttachments(initialFiles);
  const answers = answersWithDefaults(raw);
  const pages = sections(answers, cities);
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
    if (edit || path.startsWith('consents.')) return;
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
      const result = await listingService.submit(payload, key.current, await files.session(), edit);
      try {
        if (!edit) localStorage.removeItem(storageKey);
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
          <div className="lv-progress">
            <div>
              <span>
                Step {step + 1} of {steps.length} · {steps[step]}
              </span>
              <span>{Math.round(((step + 1) / steps.length) * 100)}%</span>
            </div>
            <ol>
              {steps.map((name, i) => (
                <li key={name} aria-current={step === i ? 'step' : undefined}>
                  <button
                    type="button"
                    disabled={busy || (!edit && i >= step)}
                    onClick={() => go(i)}
                    aria-label={name}
                  >
                    {name}
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <form noValidate ref={form} onSubmit={submit}>
            <h2>{headings[step]}</h2>
            <p className="lv-notice" role="status">
              {edit
                ? 'You can correct your rental rates. Deposits, taxes and other charges are locked.'
                : 'Local development · Use sample data only. Files and submissions are saved on this computer.'}
            </p>
            {step !== 4 && <p className="lv-muted">* Required fields</p>}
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
            <datalist id="listing-cities">
              {cities.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
            <fieldset disabled={busy}>
              <Fields sections={pages[step]} {...props} />
              {step === 4 && <Uploads files={files} errors={validation} attempted={attempt} />}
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
                        : 'Continue'}{' '}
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
