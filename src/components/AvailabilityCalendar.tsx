import type { Item } from '../services/operations';
import { human } from '../services/admin';

const styles: Record<string, string> = {
  confirmed: 'bg-primary-container text-primary',
  active: 'bg-primary text-white',
  hold: 'bg-accent-container text-on-surface',
  tentative: 'border border-dashed border-primary text-primary',
};

export function AvailabilityCalendar({
  start,
  end,
  entries,
  open,
  move,
}: {
  start: string;
  end: string;
  entries: Item[];
  open: (item: Item) => void;
  move: (date: string) => void;
}) {
  const duration = 1 + (Date.parse(end) - Date.parse(start)) / 86400000;
  const offset = (day: number) => new Date(Date.parse(start) + day * 86400000).toISOString().slice(0, 10);
  const days = Array.from({ length: duration }, (_, index) => offset(index));
  return (
    <section className="mt-5" aria-label="Reservations">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button onClick={() => move(offset(duration > 7 ? -1 : -duration))}>← Earlier</button>
        <b>
          {start} – {end}
        </b>
        <button onClick={() => move(offset(duration))}>Later →</button>
      </div>
      <div className={'mt-4 grid gap-1 ' + (duration > 1 ? 'sm:grid-cols-7' : '')}>
        {days.map((day) => {
          const matches = entries.filter((r) => String(r.start) <= day && String(r.end) >= day);
          return (
            <div key={day} className="bg-surface-low rounded-lg p-2 min-w-0 sm:min-h-20">
              <time className="text-xs font-bold" dateTime={day}>
                {new Date(day).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  timeZone: 'Asia/Kolkata',
                })}
              </time>
              {matches.map((r) => (
                <div
                  key={r.id}
                  className={'mt-1 p-1 rounded-md ' + (styles[String(r.status)] || 'bg-outline-variant')}
                >
                  <button
                    style={{
                      fontSize: 12,
                      border: 0,
                      padding: 2,
                      borderRadius: 4,
                      color: 'inherit',
                      textAlign: 'left',
                    }}
                    onClick={() => open(r)}
                  >
                    {human(String(r.status))} · {String(r.title || r.reference)}
                  </button>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
