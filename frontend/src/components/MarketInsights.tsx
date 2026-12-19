import { findPopularCityConfig, type CityRecommendation } from '../../../shared/citiesData';
import { CityLandmarkIcon } from './icons/CityLandmarkIcons';

function Pin() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-[1.2em] shrink-0 text-[#19834f]" aria-hidden="true">
      <path fillRule="evenodd" d="M12 23S3 13.8 3 9.5a9 9 0 1 1 18 0C21 13.8 12 23 12 23ZM12 6a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7Z" />
    </svg>
  );
}

export function MarketInsights({ recommendation }: { recommendation: CityRecommendation }) {
  const { city, headline, demandNote, recommendedFormat, hotspots } = recommendation;
  const landmark = findPopularCityConfig(city)?.landmarkId ?? 'generic';

  return (
    <section aria-label={city + ' Market Insights'} className="mt-7 grid items-center gap-5 border-t border-primary/15 pt-6 sm:grid-cols-[140px_1fr] lg:mt-9 lg:grid-cols-[16%_1fr_41%] lg:gap-7 lg:pt-8">
      <h3 className="flex items-center justify-between gap-2 font-headline text-sm font-bold uppercase leading-snug tracking-wide text-primary sm:flex-col sm:text-center">
        <span className="[overflow-wrap:anywhere]">{city} <span className="block">Market Insights</span></span>
        {landmark === 'chennai' ? (
          <img src="/images/chennai-station.svg" alt="" className="w-2/5 max-w-[148px] sm:w-full sm:mt-1" />
        ) : (
          <CityLandmarkIcon landmarkId={landmark} active className="h-16 w-20 shrink-0 sm:h-[76px]" />
        )}
      </h3>
      <div className="min-w-0">
        <p className="text-pretty font-headline text-lg font-semibold leading-snug tracking-tight text-[#102b23] lg:text-xl">
          {headline}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{demandNote}</p>
      </div>
      <div className="min-w-0 sm:col-span-2 lg:col-span-1 lg:border-l lg:border-primary/15 lg:pl-7">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
          <span className="material-symbols-outlined !text-xl" aria-hidden="true">local_shipping</span>
          Recommended format
        </p>
        <p className="mt-1.5 text-pretty font-headline text-[15px] font-semibold leading-snug text-[#102b23]">{recommendedFormat}</p>
        <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-4 lg:grid-cols-2">
          {hotspots.map(spot => (
            <li key={spot} className="flex items-center gap-1 text-xs font-medium text-primary">
              <Pin />{spot}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
