import { consentKeys } from '../../../shared/listingValidation';
import { caption, consentLabels, type Section } from './model';
import type { Attachment } from './attachments';
import type { FieldProps } from './Fields';

function display(value: unknown, type: string) {
  if (Array.isArray(value)) return value.map(caption).join(', ') || 'None selected';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (value === 'quote') return 'Quote required';
  if (type === 'money')
    return '₹' + (Number(value) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 });
  if (type === 'select') return value === 'business' ? 'Business' : caption(String(value));
  return String(value);
}

export function Review({
  pages,
  values,
  items,
  edit,
  answers,
  set,
  errors,
}: FieldProps & {
  pages: Section[][];
  values: Record<string, Record<string, unknown>>;
  items: Attachment[];
  edit: (i: number) => void;
}) {
  return (
    <>
      <h3>Check your details</h3>
      {pages.slice(0, 4).map((page, index) =>
        page.map((section) => (
          <section className="lv-review" key={section.title}>
            <h4>
              {section.title}
              <button type="button" aria-label={'Edit ' + section.title} onClick={() => edit(index)}>
                Edit
              </button>
            </h4>
            <dl>
              {section.fields.map((field) => {
                const [group, key] = field.path.split('.');
                const value = values[group][key];
                return value == null ? null : (
                  <div key={field.path}>
                    <dt>{field.label}</dt>
                    <dd>{display(value, field.type)}</dd>
                  </div>
                );
              })}
            </dl>
          </section>
        )),
      )}
      <section className="lv-review">
        <h4>
          Photos & documents
          <button type="button" aria-label="Edit photos and documents" onClick={() => edit(4)}>
            Edit
          </button>
        </h4>
        <div className="flex flex-wrap gap-2">
          {items
            .filter((i) => i.kind === 'photos')
            .map((i) => (
              <figure key={i.id}>
                <img src={i.url} alt={i.file.name} className="rounded-lg h-16 w-20 object-cover" />
                {i.cover && <figcaption>Cover</figcaption>}
              </figure>
            ))}
        </div>
        {items
          .filter((i) => i.kind === 'documents')
          .map((i) => (
            <p key={i.id}>
              {i.existing ? i.file.name : caption(i.document_type) + ' ' + i.file.name + ' ' + i.expiry}
            </p>
          ))}
      </section>
      <section className="lv-section">
        <h3>Declarations</h3>
        <p>
          Read the{' '}
          <a href="/list-vehicle#listing-policies" target="_blank" rel="noreferrer">
            Terms & Conditions and Privacy Policy
          </a>{' '}
          before submitting.
        </p>
        {consentKeys.map((key) => {
          const path = 'consents.' + key;
          return (
            <div key={key} data-path={path}>
              <label className="lv-check">
                <input
                  name={path}
                  type="checkbox"
                  checked={answers[path] === 'yes'}
                  onChange={(e) => set(path, e.target.checked ? 'yes' : 'no')}
                />
                {consentLabels[key]}
              </label>
              {errors[path] && <span className="lv-error">{errors[path]}</span>}
            </div>
          );
        })}
        <p>Submission does not guarantee publication, bookings or income.</p>
      </section>
    </>
  );
}
