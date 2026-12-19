import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function localToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

const offsets: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 };
const weekdayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleDateString('en-GB', { month: 'long' })
);
type CalendarView = 'day' | 'month' | 'year';

export function RentalStartDate() {
  const [selected, setSelected] = useState(localToday);
  const [cursor, setCursor] = useState(selected);
  const [view, setView] = useState<CalendarView>('day');
  const [yearStart, setYearStart] = useState(selected.getFullYear());
  const [placement, setPlacement] = useState<'above' | 'below' | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const activeOption = useRef<HTMLButtonElement>(null);
  const today = localToday();
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const count = new Date(year, month + 1, 0).getDate();
  const currentYear = today.getFullYear();
  const previousDisabled = view === 'day' ? first <= today
    : (view === 'month' ? year : yearStart) <= currentYear;
  const navigationUnit = view === 'day' ? 'month' : view === 'month' ? 'year' : '12 years';

  useEffect(() => {
    if (!placement) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setPlacement(null);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [placement]);

  useEffect(() => {
    if (!placement) return;
    panel.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    activeOption.current?.focus({ preventScroll: true });
  }, [cursor, placement, view]);

  function close() {
    setPlacement(null);
    trigger.current?.focus({ preventScroll: true });
  }

  function choose(date: Date) {
    setSelected(date);
    close();
  }

  function move(date: Date) {
    setCursor(date < today ? today : date);
  }

  function showMonth(targetYear: number, targetMonth: number) {
    const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
    move(new Date(targetYear, targetMonth, Math.min(cursor.getDate(), lastDay)));
  }

  function navigate(delta: number) {
    if (view === 'year') setYearStart(start => start + delta * 12);
    else if (view === 'month') showMonth(year + delta, month);
    else showMonth(year, month + delta);
  }

  function navigateDays(event: KeyboardEvent) {
    if (event.key === 'Enter') choose(cursor);
    else if (event.key in offsets) move(new Date(year, month, cursor.getDate() + offsets[event.key]));
    else if (event.key === 'PageUp') navigate(-1);
    else if (event.key === 'PageDown') navigate(1);
    else return;
    event.preventDefault();
  }

  return (
    <div ref={root} className="relative min-w-0 px-1.5 py-0.5"
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setPlacement(null);
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && placement) close();
      }}
    >
      <input type="hidden" name="startDate" value={dateKey(selected)} />
      <button
        id="hero-start-date" type="button" ref={trigger}
        aria-expanded={!!placement} aria-haspopup="dialog"
        onClick={event => {
          if (placement) return close();
          setView('day');
          const rect = event.currentTarget.getBoundingClientRect();
          setPlacement(rect.top > 380 && window.innerHeight - rect.bottom < 380 ? 'above' : 'below');
          move(selected);
        }}
        className="flex w-full items-center gap-2.5 rounded-full px-2.5 py-1.5 text-left hover:bg-[#EFF5EF] aria-expanded:bg-[#EFF5EF] focus-visible:outline-primary"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-[18px] shrink-0 text-primary" stroke="currentColor" strokeWidth="1.8">
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
          <path strokeLinecap="round" d="M8 3.2V6.5M16 3.2V6.5M3.5 9.8H20.5" />
        </svg>
        <span className="flex-1">
          <span className="block text-[11px] font-medium text-on-surface-variant leading-tight">Start Date</span>
          <span className="block mt-0.5 text-[13.5px] font-bold leading-snug whitespace-nowrap">
            {selected.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </span>
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 text-primary" stroke="currentColor" strokeWidth="1.9">
          <path strokeLinecap="round" strokeLinejoin="round" d={placement ? 'M5 12l5-5 5 5' : 'M5 8l5 5 5-5'} />
        </svg>
      </button>
      {placement && (
        <div ref={panel} role="dialog" aria-label="Choose rental start date"
          className={`absolute left-1/2 -translate-x-1/2 z-50 w-[min(320px,calc(100vw-32px))] rounded-2xl bg-[#FCFBF8] shadow-[0_16px_42px_rgba(6,75,56,0.2)] overflow-hidden border border-[#D4E2D6] ${placement === 'above' ? 'bottom-[calc(100%+12px)]' : 'top-[calc(100%+12px)]'}`}
        >
          <div className="flex items-center justify-between bg-primary-deep text-white px-3 py-2.5">
            <div>
              <p aria-live="polite" className="pl-1 text-[10px] uppercase font-bold tracking-[0.12em] text-lime-accent">
                {view === 'day' ? 'Start date' : view === 'month' ? 'Choose month' : `Years ${yearStart} – ${yearStart + 11}`}
              </p>
              <div className="flex gap-1 font-headline text-sm font-semibold">
                {(['month', 'year'] as const).map(unit => (
                  <button key={unit} type="button" aria-expanded={view === unit}
                    aria-label={`Choose ${unit}, ${unit === 'month' ? months[month] : year}`}
                    onClick={() => {
                      setYearStart(currentYear + Math.floor((year - currentYear) / 12) * 12);
                      setView(view === unit ? 'day' : unit);
                    }}
                    className="flex h-8 items-center gap-1 rounded-lg px-1 hover:bg-white/10 aria-expanded:bg-white/15 focus-visible:outline-lime-accent">
                    {unit === 'month' ? months[month] : year}
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 text-lime-accent" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d={view === unit ? 'M4 10l4-4 4 4' : 'M4 6l4 4 4-4'} />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-1">
              {[-1, 1].map(delta => (
                <button key={delta} type="button" aria-label={`${delta < 0 ? 'Previous' : 'Next'} ${navigationUnit}`}
                  disabled={delta < 0 && previousDisabled} onClick={() => navigate(delta)}
                  className="size-8 grid place-items-center rounded-full border border-white/30 hover:enabled:bg-white/15 disabled:opacity-35">
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d={delta < 0 ? 'M12 5l-5 5 5 5' : 'M8 5l5 5-5 5'} />
                  </svg>
                </button>
              ))}
            </div>
          </div>
          {view !== 'day' ? (
            <div className="grid grid-cols-3 gap-2 p-3 text-sm font-semibold text-primary">
              {months.map((name, index) => {
                const isYear = view === 'year';
                const optionYear = yearStart + index;
                const active = isYear ? year === optionYear : index === month;
                return (
                  <button key={name} type="button" ref={active ? activeOption : undefined}
                    aria-pressed={active} aria-label={isYear ? String(optionYear) : name}
                    disabled={!isYear && year === currentYear && index < today.getMonth()}
                    onClick={() => {
                      if (isYear) showMonth(optionYear, month);
                      else showMonth(year, index);
                      setView(isYear ? 'month' : 'day');
                    }}
                    className="h-11 rounded-xl enabled:hover:bg-[#E7F4EA] disabled:text-[#A9B3AD] aria-pressed:!bg-primary-deep aria-pressed:text-white focus-visible:outline-emerald">
                    {isYear ? optionYear : name.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-7 justify-items-center gap-y-0.5 px-3 py-2 text-[13px] font-semibold" onKeyDown={navigateDays}>
              {weekdayNames.map(day => <span key={day} aria-hidden="true" className="text-[11px] leading-7 text-primary/80">{day}</span>)}
              {Array.from({ length: count }, (_, index) => {
                const date = new Date(year, month, index + 1);
                const isToday = +date === +today;
                const active = +date === +cursor;
                return (
                  <button type="button" key={index} ref={active ? activeOption : undefined} tabIndex={active ? 0 : -1}
                    disabled={date < today} aria-label={date.toLocaleDateString('en-GB', { dateStyle: 'full' })}
                    aria-pressed={+date === +selected} aria-current={isToday ? 'date' : undefined}
                    style={index === 0 ? { gridColumnStart: first.getDay() + 1 } : undefined}
                    onClick={() => choose(date)}
                    className="size-9 rounded-full disabled:text-[#A9B3AD] enabled:hover:bg-[#E7F4EA] aria-pressed:!bg-primary-deep aria-pressed:text-white aria-[current=date]:ring-1 ring-primary focus-visible:outline-emerald">
                    {index + 1}
                  </button>
                );
              })}
            </div>
          )}
          <div className="flex items-center justify-between border-t border-outline-variant px-3 py-2 text-xs font-bold text-primary">
            <button type="button" className="rounded-full bg-[#E7F4EA] px-4 py-2 hover:bg-primary-container" onClick={() => choose(today)}>Today</button>
            <button type="button" className="rounded-full px-3 py-2 hover:bg-[#E7F4EA]" onClick={close}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
