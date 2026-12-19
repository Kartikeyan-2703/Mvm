import { useRef, useState, type ComponentProps } from 'react';
import { ListingIcon } from './ListingIcon';
import { caption } from './model';

const icons: Record<string, ComponentProps<typeof ListingIcon>['name']> = {
  'owner.owner_type': 'person',
  'owner.contact_preference': 'chat',
  'owner.state': 'pin',
  'vehicle.category': 'truck',
  'vehicle.condition': 'tools',
  'vehicle.ownership': 'shield',
  'vehicle.dimension_unit': 'measure',
  'vehicle.seating': 'seat',
  'vehicle.equipment_condition': 'tools',
  'vehicle.taxes': 'income',
  'vehicle.delivery_charge': 'income',
  document_type: 'file',
};

export function ListingDropdown({
  options,
  field,
  placeholder = 'Select an option',
  ...props
}: ComponentProps<'select'> & { options: readonly string[]; field: string; placeholder?: string }) {
  return (
    <span className="lv-dropdown">
      <ListingIcon name={icons[field] ?? 'calendar'} />
      <select {...props}>
        <option value="">{placeholder}</option>
        {options.map((key) => (
          <option key={key} value={key}>
            {field === 'owner.owner_type' && key === 'business' ? 'Business' : caption(key)}
          </option>
        ))}
      </select>
    </span>
  );
}

export function CityDropdown({
  options,
  value,
  choose,
  ...props
}: Omit<ComponentProps<'input'>, 'value'> & {
  options: string[];
  value: string;
  choose: (city: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [above, setAbove] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = props.id + '-options';
  const query = value.trim().toLowerCase();
  const matches = options.includes(value)
    ? options
    : options.filter((city) => city.toLowerCase().includes(query));

  function show() {
    const box = input.current!.getBoundingClientRect();
    setAbove(window.innerHeight - box.bottom < 260 && box.top > 310);
    setActive(-1);
    setOpen(true);
  }
  function select(city: string) {
    choose(city);
    setOpen(false);
  }
  return (
    <div className="lv-dropdown" data-above={above}>
      <ListingIcon name="pin" />
      <input
        {...props}
        ref={input}
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={open && matches[active] ? listId + active : undefined}
        autoComplete="off"
        placeholder="Search by city"
        value={value}
        onClick={() => {
          if (options.includes(value)) input.current?.select();
          show();
        }}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          props.onChange?.(event);
          show();
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Escape' && open) {
            event.preventDefault();
            setOpen(false);
          } else if (event.key === 'Enter' && open && matches[active]) {
            event.preventDefault();
            select(matches[active]);
          } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (!open) show();
            if (!matches.length) return;
            const direction = event.key === 'ArrowDown' ? 1 : -1;
            const next =
              !open || active < 0
                ? direction > 0
                  ? 0
                  : matches.length - 1
                : (active + direction + matches.length) % matches.length;
            setActive(next);
            requestAnimationFrame(() =>
              document.getElementById(listId + next)?.scrollIntoView({ block: 'nearest' }),
            );
          }
        }}
      />
      {open && (
        <ul className="lv-cities" id={listId} role="listbox" aria-label="Matching cities">
          {matches.map((city, i) => (
            <li
              key={city}
              id={listId + i}
              role="option"
              aria-selected={city === value}
              data-active={active === i}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(city)}
            >
              {city}
            </li>
          ))}
          {!matches.length && (
            <li role="option" aria-disabled="true">
              No matching cities
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
