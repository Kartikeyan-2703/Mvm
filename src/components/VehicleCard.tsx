import { Link } from 'react-router-dom';
import type { Vehicle } from '../data/marketplaceData';

interface VehicleCardProps {
  vehicle: Vehicle;
  badgeTone?: 'success' | 'accent';
}

export function VehicleCard({ vehicle, badgeTone }: VehicleCardProps) {
  const tone = badgeTone ?? (vehicle.status === 'Event Ready' ? 'success' : 'success');
  const statusClass =
    tone === 'accent'
      ? 'bg-accent-container text-on-accent-container'
      : 'bg-success-container text-on-success-container';

  return (
    <article
      data-component-id="card-action"
      data-component-type="card"
      data-component-variant="action"
      className="bg-surface rounded-lg border border-outline-variant overflow-hidden shadow-sm transition-transform duration-state-change hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between h-full"
    >
      <div className="relative aspect-[4/3] bg-surface-container overflow-hidden">
        <img src={vehicle.image} alt={`${vehicle.title} in ${vehicle.city}`} className="w-full h-full object-cover" />
        <span
          className="absolute top-3 left-3 bg-surface text-on-surface px-3 py-1 rounded-full text-label-sm shadow-sm"
          data-design-text-token="label-sm"
        >
          {vehicle.type}
        </span>
        <span
          className={`absolute top-3 right-3 px-3 py-1 rounded-full text-label-sm ${statusClass}`}
          data-design-text-token="label-sm"
        >
          {vehicle.status}
        </span>
      </div>
      <div className="p-5 flex flex-col gap-3 flex-1 justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1 text-on-surface-variant">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              location_on
            </span>
            <span className="text-label-sm" data-design-text-token="label-sm">
              {vehicle.city}, TN
            </span>
          </div>
          <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
            {vehicle.title}
          </h3>
          <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
            {vehicle.highlights}
          </p>
        </div>
        <footer className="pt-3 border-t border-outline-variant flex items-center justify-between gap-2">
          <div>
            <p className="font-headline text-title-lg text-on-surface tabular-nums" data-design-text-token="title-lg">
              ₹{vehicle.daily.toLocaleString('en-IN')}
              <span className="text-body-md font-normal text-on-surface-variant">/day</span>
            </p>
            <p className="text-label-sm text-on-surface-variant tabular-nums" data-design-text-token="label-sm">
              ₹{vehicle.weekly.toLocaleString('en-IN')}/week
            </p>
          </div>
          <Link
            to={`/vehicles/${vehicle.id}`}
            className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-primary text-on-primary text-label-lg transition-colors duration-state-change hover:bg-primary-hover shrink-0"
          >
            <span data-design-text-token="label-lg">View Details</span>
          </Link>
        </footer>
      </div>
    </article>
  );
}
