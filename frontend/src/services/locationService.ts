import type { ICity, IState } from '@countrystatecity/countries-browser';
import {
  DEFAULT_CITY,
  POPULAR_CITIES,
  findPopularCityConfig,
  getCityRecommendation,
  normalizeCitySelection,
  type CityRecommendation,
} from '../../../shared/citiesData';
import type { Vehicle } from '../data/marketplaceData';

export interface IndianStateSummary {
  iso2: string;
  name: string;
  lat: number | null;
  lng: number | null;
}

export interface IndianCityEntry {
  id: number;
  name: string;
  stateCode: string;
  stateName: string;
  lat: number | null;
  lng: number | null;
}

export interface CityMarketplaceResult {
  city: string;
  hasExactMatches: boolean;
  exactMatchCount: number;
  featuredVehicles: Vehicle[];
  cityVehicles: Vehicle[];
  recommendation: CityRecommendation;
}

let browserModulePromise: Promise<typeof import('@countrystatecity/countries-browser')> | null = null;
let indianStatesCache: IndianStateSummary[] | null = null;
const stateCitiesCache = new Map<string, IndianCityEntry[]>();
let allIndiaCitiesCache: IndianCityEntry[] | null = null;

async function getCountriesBrowserModule() {
  if (!browserModulePromise) {
    browserModulePromise = import('@countrystatecity/countries-browser').then((mod) => {
      mod.configure({
        timeout: 8000,
        cacheSize: 100,
      });
      return mod;
    });
  }
  return browserModulePromise;
}

function parseCoordinate(value: string | null | undefined): number | null {
  if (!value) return null;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateHaversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeStateRecord(state: IState): IndianStateSummary {
  return {
    iso2: state.iso2,
    name: state.name,
    lat: parseCoordinate(state.latitude),
    lng: parseCoordinate(state.longitude),
  };
}

function normalizeCityRecord(city: ICity, stateNameLookup: Map<string, string>): IndianCityEntry {
  const stateCode = city.state_code ?? 'IN';
  return {
    id: city.id,
    name: city.name,
    stateCode,
    stateName: stateNameLookup.get(stateCode) ?? (city.state_code || 'India'),
    lat: parseCoordinate(city.latitude),
    lng: parseCoordinate(city.longitude),
  };
}

/**
 * Lazily loads all Indian states & UTs via @countrystatecity/countries-browser.
 * Never invoked during initial homepage load.
 */
export async function loadIndianStates(): Promise<IndianStateSummary[]> {
  if (indianStatesCache) return indianStatesCache;

  const { getStatesOfCountry } = await getCountriesBrowserModule();
  const rawStates = await getStatesOfCountry('IN');

  if (!rawStates || rawStates.length === 0) {
    throw new Error('Could not reach the Indian cities directory. Popular cities remain available.');
  }

  indianStatesCache = rawStates
    .map(normalizeStateRecord)
    .sort((a, b) => a.name.localeCompare(b.name));

  return indianStatesCache;
}

/**
 * Lazily loads all cities belonging to a specific Indian state (cached per state).
 */
export async function loadCitiesForIndianState(stateCode: string, stateName?: string): Promise<IndianCityEntry[]> {
  const normalizedCode = stateCode.trim().toUpperCase();
  const cached = stateCitiesCache.get(normalizedCode);
  if (cached) return cached;

  const states = await loadIndianStates();
  const stateLookup = new Map(states.map((s) => [s.iso2, s.name]));
  if (stateName && !stateLookup.has(normalizedCode)) {
    stateLookup.set(normalizedCode, stateName);
  }

  const { getCitiesOfState } = await getCountriesBrowserModule();
  const rawCities = await getCitiesOfState('IN', normalizedCode);

  if (!rawCities || rawCities.length === 0) {
    throw new Error(`Unable to load cities for ${stateName ?? normalizedCode}. Please retry.`);
  }

  const normalized = rawCities
    .map((city) => normalizeCityRecord(city, stateLookup))
    .sort((a, b) => a.name.localeCompare(b.name));

  stateCitiesCache.set(normalizedCode, normalized);
  return normalized;
}

/**
 * Lazily loads and indexes all Indian cities across all states for cross-state search.
 */
export async function loadAllIndianCitiesGrouped(): Promise<IndianCityEntry[]> {
  if (allIndiaCitiesCache) return allIndiaCitiesCache;

  const states = await loadIndianStates();
  const stateLookup = new Map(states.map((s) => [s.iso2, s.name]));

  const { getCitiesOfState } = await getCountriesBrowserModule();
  // Fetch per-state city files directly to avoid v3's null-state cities/IN.json 404 lookup
  const cityArrays = await Promise.all(
    states.map((state) => getCitiesOfState('IN', state.iso2)),
  );
  const rawCities = cityArrays.flat();

  if (rawCities.length === 0) {
    throw new Error('Could not load the full India city list. Please check your connection and try again.');
  }

  const deduped = new Map<string, IndianCityEntry>();
  for (const city of rawCities) {
    const entry = normalizeCityRecord(city, stateLookup);
    const key = `${entry.name.toLowerCase()}__${entry.stateCode}`;
    if (!deduped.has(key)) {
      deduped.set(key, entry);
    }
  }

  allIndiaCitiesCache = Array.from(deduped.values()).sort((a, b) => a.name.localeCompare(b.name));
  return allIndiaCitiesCache;
}

/**
 * Resolves GPS coordinates to the nearest Moveon Popular City (within 65 km)
 * or performs a lightweight 2-fetch lookup using Indian state + state cities data.
 */
export async function findNearestIndianCity(
  lat: number,
  lng: number,
): Promise<{ city: string; stateName: string }> {
  let closestPopular = POPULAR_CITIES[0];
  let minPopularDistance = Number.POSITIVE_INFINITY;

  for (const popularCity of POPULAR_CITIES) {
    const distance = calculateHaversineKm(lat, lng, popularCity.lat, popularCity.lng);
    if (distance < minPopularDistance) {
      minPopularDistance = distance;
      closestPopular = popularCity;
    }
  }

  if (minPopularDistance <= 65) {
    return {
      city: closestPopular.name,
      stateName: closestPopular.state,
    };
  }

  try {
    const states = await loadIndianStates();
    const rankedStates = states
      .filter((s) => s.lat !== null && s.lng !== null)
      .map((s) => ({
        state: s,
        distance: calculateHaversineKm(lat, lng, s.lat as number, s.lng as number),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 2);

    let bestCity: { city: string; stateName: string; distance: number } | null = null;

    for (const candidate of rankedStates) {
      const cities = await loadCitiesForIndianState(candidate.state.iso2, candidate.state.name);
      for (const entry of cities) {
        if (entry.lat === null || entry.lng === null) continue;
        const distance = calculateHaversineKm(lat, lng, entry.lat, entry.lng);
        if (!bestCity || distance < bestCity.distance) {
          bestCity = {
            city: normalizeCitySelection(entry.name),
            stateName: entry.stateName,
            distance,
          };
        }
      }
    }

    if (bestCity && bestCity.distance < 350) {
      const popularMatch = findPopularCityConfig(bestCity.city);
      return {
        city: popularMatch ? popularMatch.name : bestCity.city,
        stateName: popularMatch ? popularMatch.state : bestCity.stateName,
      };
    }
  } catch {
    // Graceful fallback to closest supported metro or Chennai if CDN is offline
  }

  return {
    city: closestPopular.name || DEFAULT_CITY,
    stateName: closestPopular.state || 'Tamil Nadu',
  };
}

const FEATURED_TYPE_PRIORITY: ReadonlyArray<Vehicle['type']> = [
  'Food Truck',
  'Food Trailer',
  'Food Cart',
];

function appendFromPoolByTypePriority(
  target: Vehicle[],
  pickedIds: Set<string>,
  representedTypes: Set<Vehicle['type']>,
  pool: readonly Vehicle[],
  limit: number,
): void {
  for (const type of FEATURED_TYPE_PRIORITY) {
    if (target.length >= limit) return;
    if (representedTypes.has(type)) continue;
    const match = pool.find((vehicle) => vehicle.type === type && !pickedIds.has(vehicle.id));
    if (match) {
      target.push(match);
      pickedIds.add(match.id);
      representedTypes.add(match.type);
    }
  }

  for (const vehicle of pool) {
    if (target.length >= limit) return;
    if (!pickedIds.has(vehicle.id)) {
      target.push(vehicle);
      pickedIds.add(vehicle.id);
      representedTypes.add(vehicle.type);
    }
  }
}

function selectFeaturedVehicles(
  exactMatches: readonly Vehicle[],
  fallbackPool: readonly Vehicle[],
  limit = 4,
): Vehicle[] {
  const selected: Vehicle[] = [];
  const pickedIds = new Set<string>();
  const representedTypes = new Set<Vehicle['type']>();

  // Prioritize one representative of each available core type in the active city before extra slots
  appendFromPoolByTypePriority(selected, pickedIds, representedTypes, exactMatches, limit);

  if (selected.length < limit) {
    appendFromPoolByTypePriority(selected, pickedIds, representedTypes, fallbackPool, limit);
  }

  return selected;
}

/**
 * Temporary client-side demo marketplace retrieval structured cleanly
 * for future backend API replacement.
 */
export async function fetchCityMarketplaceData(
  selectedCity: string,
  allVehicles: readonly Vehicle[],
  selectedState?: string,
  delayMs = 220,
): Promise<CityMarketplaceResult> {
  if (delayMs > 0) {
    await new Promise((resolve) => window.setTimeout(resolve, delayMs));
  }

  const normalizedCity = normalizeCitySelection(selectedCity || DEFAULT_CITY);
  const exactMatches = allVehicles.filter(
    (v) => v.city.toLowerCase() === normalizedCity.toLowerCase(),
  );

  const popularMatch = findPopularCityConfig(normalizedCity);
  const regionalMatches =
    exactMatches.length > 0
      ? exactMatches
      : popularMatch
        ? allVehicles.filter((v) => v.locationDetail.toLowerCase().includes(popularMatch.state.toLowerCase()))
        : [];

  const fallbackPool = regionalMatches.length > 0 ? regionalMatches : [...allVehicles];
  const featuredVehicles = selectFeaturedVehicles(exactMatches, fallbackPool, 4);

  return {
    city: normalizedCity,
    hasExactMatches: exactMatches.length > 0,
    exactMatchCount: exactMatches.length,
    featuredVehicles,
    cityVehicles: exactMatches.length > 0 ? exactMatches : fallbackPool,
    recommendation: getCityRecommendation(normalizedCity, selectedState),
  };
}
