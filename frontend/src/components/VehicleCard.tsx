import { useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { getCityStateBadge } from '../../../shared/citiesData';
import type { Vehicle } from '../data/marketplaceData';

interface VehicleCardProps {
  vehicle: Vehicle & {headline?: string};
  estimatedRent?: number;
  badgeTone?: 'success' | 'accent';
}

export function VehicleCard({ vehicle, estimatedRent }: VehicleCardProps) {
  const [isFavorited, setIsFavorited] = useState(false);

  const handleToggleFavorite = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsFavorited((prev) => !prev);
  };

  return (
    <article
      data-component-id="card-action"
      data-component-type="card"
      data-component-variant="action"
      className="w-full max-w-[420px] mx-auto bg-surface rounded-2xl border border-outline-variant overflow-hidden shadow-sm transition-transform duration-state-change hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between h-full"
    >
      <div className="relative aspect-[16/10] bg-surface-container overflow-hidden">
        <img src={vehicle.image} alt={`${vehicle.title} in ${vehicle.city}`} className="w-full h-full object-cover" />
        <span
          className="absolute top-3 left-3 bg-[#EAF5D8] text-[#18221D] border border-[#D4E7BA]/80 font-semibold px-3 py-1 rounded-full text-label-sm shadow-sm"
          data-design-text-token="label-sm"
        >
          {vehicle.type}{vehicle.availableFrom.startsWith('Unavailable')?' · Unavailable':''}
        </span>
        <button
          type="button"
          onClick={handleToggleFavorite}
          aria-pressed={isFavorited}
          aria-label={isFavorited ? `Remove ${vehicle.title} from favourites` : `Save ${vehicle.title} to favourites`}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full inline-flex items-center justify-center backdrop-blur-sm transition-colors duration-state-change ${
            isFavorited
              ? 'bg-white/95 border border-white text-error shadow-sm'
              : 'bg-black/20 border border-white/25 text-white hover:bg-black/35'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill={isFavorited ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
          >
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
        </button>
      </div>
      <div className="p-3.5 sm:p-4 flex flex-col gap-2.5 flex-1 justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1 text-on-surface-variant">
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              location_on
            </span>
            <span className="text-label-sm" data-design-text-token="label-sm">
              {vehicle.city}, {getCityStateBadge(vehicle.city, vehicle.locationDetail)}
            </span>
          </div>
          <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
            {vehicle.title}
          </h3>
          <p className="text-body-md text-on-surface-variant line-clamp-2" data-design-text-token="body-md">
            {vehicle.highlights}
          </p>
        </div>
        {estimatedRent !== undefined && Number.isFinite(estimatedRent) && (
          <p className="text-primary text-body-md font-semibold">
            Estimated rent ₹{estimatedRent.toLocaleString('en-IN')}
          </p>
        )}
        <footer className="pt-2.5 border-t border-outline-variant flex items-center justify-between gap-2">
          <div>
            <p className="font-headline text-title-lg text-on-surface tabular-nums" data-design-text-token="title-lg">
              {vehicle.headline ?? ('₹'+vehicle.daily.toLocaleString('en-IN')+'/day')}
            </p>
            {Number.isFinite(vehicle.daily) && Number.isFinite(vehicle.weekly) && <p className="text-label-sm text-on-surface-variant tabular-nums" data-design-text-token="label-sm">
              ₹{vehicle.weekly.toLocaleString('en-IN')}/week
            </p>}
          </div>
          <Link
            to={`/vehicles/${vehicle.id}`}
            className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-full bg-primary text-on-primary text-[12px] font-semibold transition-colors duration-state-change hover:bg-primary-hover shrink-0"
          >
            <span data-design-text-token="label-lg">View Details</span>
          </Link>
        </footer>
      </div>
    </article>
  );
}
