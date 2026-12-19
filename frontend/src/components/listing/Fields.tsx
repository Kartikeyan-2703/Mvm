import { ListingIcon } from './ListingIcon';
import { CityDropdown, ListingDropdown } from './ListingDropdown';
import { lockedField } from '../../../../shared/corrections';
import { caption, type Answers, type Field, type Section } from './model';
import { useDirectory } from '../../services/directory';

export interface FieldProps {
  correcting?: boolean;
  answers: Answers;
  set: (key: string, value: string | string[]) => void;
  errors: Record<string, string>;
}
const icons: Record<string, 'person' | 'mail' | 'phone' | 'chat' | undefined> = {
  'owner.full_name': 'person',
  'owner.email': 'mail',
  'owner.mobile': 'phone',
  'owner.whatsapp': 'chat',
} as const;
function Control({ field, answers, set, errors, correcting }: FieldProps & { field: Field }) {
  const { path, label, type, options = [], optional, hint } = field;
  const dir = useDirectory();
  const dirLabels = dir?.labels;
  const labelFor = (key: string) => dirLabels?.[key] || caption(key);
  const equipmentGroupTitles: Record<string, string> = {
    cooking: 'Cooking',
    storage: 'Storage & refrigeration',
    'preparation and serving': 'Preparation & serving',
    'cleaning and safety': 'Cleaning & safety',
    electrical: 'Electrical',
    'water and sanitation': 'Water & sanitation',
  };
  const groupOrder = Object.keys(equipmentGroupTitles);
  const fallbackGroup = (k: string) =>
    ['burner', 'range', 'fryer', 'griddle', 'grill', 'oven', 'microwave', 'other_cooking'].includes(k)
      ? 'cooking'
      : ['refrigerator', 'freezer', 'chiller', 'cabinets', 'other_storage'].includes(k)
        ? 'storage'
        : ['prep_counter', 'worktable', 'serving_counter', 'serving_window', 'display_cabinet', 'exhaust', 'other_serving'].includes(k)
          ? 'preparation and serving'
          : 'cleaning and safety';
  const groupedOptions =
    path === 'vehicle.equipment'
      ? [...options].sort((a, b) => {
          const ga = dir?.options.find((o) => o.name === a)?.group || fallbackGroup(a);
          const gb = dir?.options.find((o) => o.name === b)?.group || fallbackGroup(b);
          const ia = groupOrder.indexOf(ga);
          const ib = groupOrder.indexOf(gb);
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        })
      : options;
  const icon = !correcting && icons[path];
  const value = answers[path] ?? '';
  const error = errors[path];
  const check = path === 'owner.whatsapp' ? 'same' : path === 'rates.event' ? 'quote' : null;
  const disabled = !!check && answers[check] === 'yes';
  const attr = {
    id: path,
    name: path,
    disabled: disabled || (correcting && lockedField(path)),
    'aria-invalid': !!error,
    'aria-describedby': error ? path + '-error' : undefined,
    value: disabled && check === 'quote' ? '' : value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      set(path, e.target.value),
  };
  const multi = type === 'multi';
  const choice = multi || type === 'yesno';
  const title = (
    <>
      {label}
      {!optional && (
        <span aria-hidden="true" className="text-emerald">
          {' '}
          *
        </span>
      )}
    </>
  );
  const selected = Array.isArray(value) ? value : [];
  return (
    <div className={'lv-field ' + (multi || type === 'area' ? 'lv-wide' : '')} data-path={path}>
      {choice ? (
        <fieldset disabled={attr.disabled} aria-describedby={attr['aria-describedby']}>
          <legend>{title}</legend>
          <div className={multi ? 'lv-multi' : 'lv-toggle'}>
            {groupedOptions.map((key, idx) => {
              const checked = multi ? selected.includes(key) : value === key;
              const currentGroup =
                path === 'vehicle.equipment'
                  ? dir?.options.find((o) => o.name === key)?.group || fallbackGroup(key)
                  : undefined;
              const prevGroup =
                path === 'vehicle.equipment' && idx > 0
                  ? dir?.options.find((o) => o.name === groupedOptions[idx - 1])?.group ||
                    fallbackGroup(groupedOptions[idx - 1])
                  : undefined;
              const group =
                currentGroup && currentGroup !== prevGroup
                  ? equipmentGroupTitles[currentGroup] || caption(currentGroup)
                  : undefined;
              return (
                <div key={key} className="contents">
                  {group && <strong className="lv-wide">{group}</strong>}
                  <label>
                    <input
                      type={multi ? 'checkbox' : 'radio'}
                      name={path}
                      value={key}
                      checked={checked}
                      onChange={() =>
                        set(
                          path,
                          multi ? (checked ? selected.filter((k) => k !== key) : [...selected, key]) : key,
                        )
                      }
                    />
                    {labelFor(key)}
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>
      ) : (
        <>
          <label htmlFor={path}>{title}</label>
          {type === 'select' ? (
            <ListingDropdown
              {...attr}
              field={path}
              options={options}
              placeholder={
                path === 'owner.owner_type'
                  ? 'Select owner type'
                  : path === 'owner.contact_preference'
                    ? 'Select contact method'
                    : 'Select an option'
              }
            />
          ) : type === 'city' ? (
            <CityDropdown
              {...attr}
              value={String(value)}
              options={options}
              choose={(city) => set(path, city)}
            />
          ) : type === 'area' ? (
            <textarea {...attr} rows={path === 'vehicle.description' ? 4 : 2} placeholder={hint} />
          ) : (
            <>
              <div className={type === 'money' ? 'lv-money' : icon ? 'lv-contact-input' : ''}>
                {icon && <ListingIcon name={icon} />}
                {type === 'money' && <span>₹</span>}
                <input
                  {...attr}
                  type={type === 'money' ? 'text' : type}
                  step={type === 'number' ? 'any' : undefined}
                  inputMode={type === 'money' ? 'decimal' : path.endsWith('.pin') ? 'numeric' : undefined}
                  placeholder={
                    type === 'tel'
                      ? '+91 98765 43210'
                      : type === 'money'
                        ? '0.00'
                        : icon === 'person'
                          ? 'e.g. Karthik Sundaram'
                          : icon === 'mail'
                            ? 'owner@example.com'
                            : hint
                  }
                />
              </div>
            </>
          )}
        </>
      )}
      {check && (
        <label className="lv-check">
          <input
            type="checkbox"
            checked={disabled}
            disabled={correcting && lockedField(path)}
            onChange={(e) => set(check, e.target.checked ? 'yes' : 'no')}
          />
          {check === 'same' ? 'Same as mobile' : 'Quote required'}
        </label>
      )}
      {error && (
        <span id={path + '-error'} className="lv-error">
          {type === 'city' ? 'Choose a supported city from the list.' : error}
        </span>
      )}
    </div>
  );
}

export function Fields({ sections, ...props }: FieldProps & { sections: Section[] }) {
  return sections.map((section) => (
    <section key={section.title} className="lv-section">
      <h3>{section.title}</h3>
      {section.hint && <p>{section.hint}</p>}
      <div className="lv-grid">
        {section.fields.map((field) => (
          <Control field={field} key={field.path} {...props} />
        ))}
      </div>
      {section.fields[0].path.startsWith('rates.') && (
        <>
          <p>This is the rate you want to receive. Moveon sets the final price shown to customers.</p>
          {props.errors.rates && (
            <p data-path="rates" className="lv-error">
              {props.errors.rates}
            </p>
          )}
        </>
      )}
    </section>
  ));
}
