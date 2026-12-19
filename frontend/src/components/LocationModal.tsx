import {useDirectory} from '../services/directory'
import { useCallback, useEffect, useMemo, useState } from 'react';
import { POPULAR_CITIES } from '../../../shared/citiesData';
import { useLocationContext } from '../context/locationContextStore';
import {
  loadAllIndianCitiesGrouped,
  loadCitiesForIndianState,
  loadIndianStates,
  type IndianCityEntry,
  type IndianStateSummary,
} from '../services/locationService';
import { CityLandmarkIcon } from './icons/CityLandmarkIcons';

function LocationModalDialog() {
 const dir=useDirectory()
  const {
    selectedCity,
    selectCity,
    detectUserLocation,
    isDetectingLocation,
    geoError,
    clearGeoError,
    closeLocationModal,
  } = useLocationContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [showAllCities, setShowAllCities] = useState(false);

  // Lazy state-grouped directory states
  const [states, setStates] = useState<IndianStateSummary[]>([]);
  const [statesLoading, setStatesLoading] = useState(false);
  const [statesError, setStatesError] = useState<string | null>(null);

  const [expandedStateCode, setExpandedStateCode] = useState<string | null>(null);
  const [stateCitiesMap, setStateCitiesMap] = useState<Record<string, IndianCityEntry[]>>({});
  const [loadingStateCode, setLoadingStateCode] = useState<string | null>(null);
  const [stateCitiesError, setStateCitiesError] = useState<string | null>(null);

  // Lazy cross-state search index
  const [allCities, setAllCities] = useState<IndianCityEntry[]>([]);
  const [allCitiesLoading, setAllCitiesLoading] = useState(false);
  const [allCitiesError, setAllCitiesError] = useState<string | null>(null);

  const ensureStatesLoaded = useCallback(async () => {
    if (states.length > 0 || statesLoading) return;
    setStatesLoading(true);
    setStatesError(null);
    try {
      const loaded = await loadIndianStates();
      setStates(loaded);
    } catch (err) {
      setStatesError(err instanceof Error ? err.message : 'Unable to load Indian states right now.');
    } finally {
      setStatesLoading(false);
    }
  }, [states.length, statesLoading]);

  const ensureAllCitiesLoaded = useCallback(async () => {
    if (allCities.length > 0 || allCitiesLoading) return;
    setAllCitiesLoading(true);
    setAllCitiesError(null);
    try {
      const loaded = await loadAllIndianCitiesGrouped();
      setAllCities(loaded);
    } catch (err) {
      setAllCitiesError(err instanceof Error ? err.message : 'Could not search the complete India city list.');
    } finally {
      setAllCitiesLoading(false);
    }
  }, [allCities.length, allCitiesLoading]);

  // Escape key dismissal
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeLocationModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeLocationModal]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (value.trim().length >= 2) {
      void ensureAllCitiesLoaded();
    }
  };

  const handleToggleAllCities = () => {
    const nextOpen = !showAllCities;
    setShowAllCities(nextOpen);
    if (nextOpen) {
      void ensureStatesLoaded();
    }
  };

  const handleToggleState = async (state: IndianStateSummary) => {
    if (expandedStateCode === state.iso2) {
      setExpandedStateCode(null);
      return;
    }

    setExpandedStateCode(state.iso2);
    setStateCitiesError(null);

    if (stateCitiesMap[state.iso2]) return;

    setLoadingStateCode(state.iso2);
    try {
      const cities = await loadCitiesForIndianState(state.iso2, state.name);
      setStateCitiesMap((prev) => ({
        ...prev,
        [state.iso2]: cities,
      }));
    } catch (err) {
      setStateCitiesError(err instanceof Error ? err.message : `Could not load cities for ${state.name}.`);
    } finally {
      setLoadingStateCode(null);
    }
  };

  const handleCitySelect = (cityName: string, stateName?: string) => {
    selectCity(cityName, { stateName, showLoader: true });
    closeLocationModal();
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPopularCities = useMemo(() => {
   const popular=POPULAR_CITIES.filter(c=>!dir?.cities.some(x=>x.name===c.name&&!x.active))
   const cities=[...popular,...(dir?.cities||[]).filter(c=>c.active&&!popular.some(p=>p.name===c.name)).map(c=>({...c,landmarkId:'generic' as const,id:c.name,aliases:[]}))]
   if(!normalizedQuery)return cities
   return cities.filter(
      (city) =>
        city.name.toLowerCase().includes(normalizedQuery) ||
        city.state.toLowerCase().includes(normalizedQuery) ||
        city.aliases?.some((alias) => alias.toLowerCase().includes(normalizedQuery)),
    );
  }, [normalizedQuery,dir]);

  const searchResultsGroupedByState = useMemo(() => {
    if (normalizedQuery.length < 2 || allCities.length === 0) return [];

    const popularNames = new Set(POPULAR_CITIES.map((p) => p.name.toLowerCase()));
    const matches = allCities
      .filter(
        (entry) =>
          (entry.name.toLowerCase().includes(normalizedQuery) ||
            entry.stateName.toLowerCase().includes(normalizedQuery)) &&
          !popularNames.has(entry.name.toLowerCase())&&!dir?.cities.some(c=>c.name===entry.name),
      )
      .slice(0, 80);

    const grouped = new Map<string, { stateName: string; stateCode: string; cities: IndianCityEntry[] }>();
    for (const match of matches) {
      const existing = grouped.get(match.stateCode);
      if (existing) {
        existing.cities.push(match);
      } else {
        grouped.set(match.stateCode, {
          stateCode: match.stateCode,
          stateName: match.stateName,
          cities: [match],
        });
      }
    }

    return Array.from(grouped.values()).sort((a, b) => a.stateName.localeCompare(b.stateName));
  }, [allCities, normalizedQuery,dir]);

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={closeLocationModal}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-4xl bg-surface rounded-t-2xl sm:rounded-2xl border border-outline-variant shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Top Search & Compact Geolocation Controls */}
        <div className="p-4 sm:p-6 border-b border-outline-variant bg-surface flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="location-modal-title"
              className="font-headline text-title-lg text-on-surface"
              data-design-text-token="title-lg"
            >
              Choose Your City
            </h2>
            <button
              type="button"
              onClick={closeLocationModal}
              aria-label="Close location modal"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant text-on-surface-variant hover:bg-surface-low hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div className="relative">
            <span
              className="material-symbols-outlined text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search for your city (e.g. Chennai, Bengaluru, Coimbatore, Jaipur)"
              aria-label="Search for your city"
              className="w-full pl-11 pr-10 py-3 rounded-lg bg-surface-low border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Clear city search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  cancel
                </span>
              </button>
            )}
          </div>

          {/* Subtle, small-icon Detect My Location control */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => void detectUserLocation()}
              disabled={isDetectingLocation}
              className="inline-flex items-center gap-1.5 text-label-lg text-primary hover:text-primary-hover disabled:opacity-60 py-1 px-1.5 -ml-1.5 rounded-md hover:bg-primary-container/35 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {isDetectingLocation ? 'progress_activity' : 'my_location'}
              </span>
              <span data-design-text-token="label-lg">
                {isDetectingLocation ? 'Detecting location…' : 'Detect my location'}
              </span>
            </button>
            <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
              Selected: <strong className="text-on-surface">{selectedCity}</strong>
            </span>
          </div>

          {geoError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-lg bg-warning-container text-on-warning-container text-body-md flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                  location_off
                </span>
                <span>{geoError}</span>
              </div>
              <button
                type="button"
                onClick={clearGeoError}
                className="text-label-sm underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        {/* Modal Body: Popular Cities + Search Results + State-Grouped All Cities */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-6 bg-surface">
          {/* Popular Cities */}
          {filteredPopularCities.length > 0 && (
            <section aria-label="Popular Cities" className="flex flex-col gap-4">
              <h3
                className="text-label-lg text-on-surface-variant text-center"
                data-design-text-token="label-lg"
              >
                Popular Cities
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {filteredPopularCities.map((city) => {
                  const isActive = selectedCity.toLowerCase() === city.name.toLowerCase();
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => handleCitySelect(city.name, city.state)}
                      aria-pressed={isActive}
                      className={`group rounded-xl p-3 border flex flex-col items-center justify-center gap-2 transition-all duration-state-change ${
                        isActive
                          ? 'bg-primary-container/50 border-primary text-primary shadow-sm'
                          : 'bg-surface border-outline-variant/80 text-on-surface-variant hover:border-primary/60 hover:bg-surface-low hover:text-on-surface'
                      }`}
                    >
                      <CityLandmarkIcon landmarkId={city.landmarkId} active={isActive} className="w-10 h-10" />
                      <span
                        className={`text-label-lg text-center ${
                          isActive ? 'text-primary font-semibold' : 'text-on-surface'
                        }`}
                        data-design-text-token="label-lg"
                      >
                        {city.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Search Results across all Indian States */}
          {normalizedQuery.length >= 2 && (
            <section aria-label="Matching Indian Cities" className="flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-outline-variant pb-2">
                <h3 className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  All Indian Cities Matching “{searchQuery.trim()}”
                </h3>
                {allCitiesLoading && (
                  <span className="text-label-sm text-primary">Loading India directory…</span>
                )}
              </div>

              {allCitiesError ? (
                <div className="p-4 rounded-xl bg-surface-low border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-body-md text-on-surface-variant">{allCitiesError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setAllCitiesError(null);
                      void ensureAllCitiesLoaded();
                    }}
                    className="px-4 py-1.5 rounded-full bg-primary text-on-primary text-label-sm self-start"
                  >
                    Retry
                  </button>
                </div>
              ) : allCitiesLoading && allCities.length === 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 animate-pulse">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div key={idx} className="h-10 rounded-lg bg-surface-container" />
                  ))}
                </div>
              ) : searchResultsGroupedByState.length > 0 ? (
                <div className="flex flex-col gap-4">
                  {searchResultsGroupedByState.map((group) => (
                    <div key={group.stateCode} className="flex flex-col gap-2">
                      <p className="text-label-sm text-primary font-semibold uppercase tracking-wide">
                        {group.stateName}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {group.cities.map((city) => {
                          const isActive = selectedCity.toLowerCase() === city.name.toLowerCase();
                          return (
                            <button
                              key={`${city.stateCode}-${city.id}-${city.name}`}
                              type="button"
                              onClick={() => handleCitySelect(city.name, city.stateName)}
                              className={`text-left px-3 py-2 rounded-lg border text-body-md transition-colors ${
                                isActive
                                  ? 'border-primary bg-primary-container/50 text-primary font-semibold'
                                  : 'border-outline-variant bg-surface-low text-on-surface hover:border-primary/60 hover:bg-surface'
                              }`}
                            >
                              {city.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                filteredPopularCities.length === 0 && (
                  <div className="p-6 rounded-xl bg-surface-low border border-outline-variant text-center flex flex-col items-center gap-1.5">
                    <span className="material-symbols-outlined text-title-lg text-outline" aria-hidden="true">
                      location_searching
                    </span>
                    <p className="text-body-md text-on-surface font-medium">
                      No cities matched “{searchQuery.trim()}”
                    </p>
                    <p className="text-label-sm text-on-surface-variant">
                      Try checking the spelling or browse by state using View All Cities below.
                    </p>
                  </div>
                )
              )}
            </section>
          )}

          {/* View All Cities Toggle & State-Grouped Browser */}
          <div className="pt-2 border-t border-outline-variant flex flex-col gap-4">
            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleToggleAllCities}
                aria-expanded={showAllCities}
                className="inline-flex items-center gap-1.5 text-label-lg text-primary hover:underline py-1 px-3 rounded-full hover:bg-primary-container/30 transition-colors"
              >
                <span data-design-text-token="label-lg">
                  {showAllCities ? 'Hide All Cities' : 'View All Cities'}
                </span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {showAllCities ? 'expand_less' : 'expand_more'}
                </span>
              </button>
            </div>

            {showAllCities && (
              <section aria-label="All Indian States and Cities" className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Browse all Indian states &amp; union territories ({states.length || 36} regions)
                  </p>
                </div>

                {statesError ? (
                  <div className="p-4 rounded-xl bg-surface-low border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-body-md text-on-surface-variant">{statesError}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setStatesError(null);
                        void ensureStatesLoaded();
                      }}
                      className="px-4 py-1.5 rounded-full bg-primary text-on-primary text-label-sm self-start"
                    >
                      Retry
                    </button>
                  </div>
                ) : statesLoading && states.length === 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 animate-pulse">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <div key={idx} className="h-11 rounded-lg bg-surface-container" />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {states.map((state) => {
                      const isExpanded = expandedStateCode === state.iso2;
                      const stateCities = stateCitiesMap[state.iso2]?.filter(x=>!dir?.cities.some(c=>c.name===x.name&&!c.active));
                      const isStateLoading = loadingStateCode === state.iso2;

                      return (
                        <div
                          key={state.iso2}
                          className="rounded-xl border border-outline-variant bg-surface-low overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => void handleToggleState(state)}
                            aria-expanded={isExpanded}
                            className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-surface transition-colors"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                                {state.name}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-surface border border-outline-variant text-mono-sm text-on-surface-variant">
                                {state.iso2}
                              </span>
                            </div>
                            <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">
                              {isExpanded ? 'expand_less' : 'expand_more'}
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="px-4 pb-4 pt-2 border-t border-outline-variant bg-surface">
                              {isStateLoading ? (
                                <p className="text-body-md text-on-surface-variant py-2">
                                  Loading cities in {state.name}…
                                </p>
                              ) : stateCitiesError && !stateCities ? (
                                <div className="flex items-center justify-between gap-2 py-2">
                                  <p className="text-body-md text-error">{stateCitiesError}</p>
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleState(state)}
                                    className="px-3 py-1 rounded-full bg-primary text-on-primary text-label-sm"
                                  >
                                    Retry
                                  </button>
                                </div>
                              ) : stateCities && stateCities.length > 0 ? (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-60 overflow-y-auto pr-1">
                                  {stateCities.map((city) => {
                                    const isActive =
                                      selectedCity.toLowerCase() === city.name.toLowerCase();
                                    return (
                                      <button
                                        key={`${state.iso2}-${city.id}-${city.name}`}
                                        type="button"
                                        onClick={() => handleCitySelect(city.name, state.name)}
                                        className={`text-left px-3 py-1.5 rounded-lg text-body-md truncate transition-colors ${
                                          isActive
                                            ? 'bg-primary text-on-primary font-semibold'
                                            : 'bg-surface-low text-on-surface hover:bg-primary-container/50 hover:text-primary'
                                        }`}
                                        title={city.name}
                                      >
                                        {city.name}
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="text-body-md text-on-surface-variant py-2">
                                  No cities listed for {state.name}.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LocationModal() {
  const { isLocationModalOpen } = useLocationContext();
  if (!isLocationModalOpen) return null;
  return <LocationModalDialog />;
}
