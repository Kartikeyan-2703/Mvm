export type LandmarkId =
  | 'chennai'
  | 'bengaluru'
  | 'hyderabad'
  | 'mumbai'
  | 'delhi'
  | 'coimbatore'
  | 'madurai'
  | 'pune'
  | 'ahmedabad'
  | 'kochi'
  | 'generic';

export interface CityConfig {
  id: string;
  name: string;
  state: string;
  stateCode: string;
  stateAbbr: string;
  lat: number;
  lng: number;
  aliases?: string[];
  landmarkId: Exclude<LandmarkId, 'generic'>;
}

export interface CityRecommendation {
  city: string;
  headline: string;
  hotspots: string[];
  recommendedFormat: string;
  demandNote: string;
  eventHighlight: string;
}

/**
 * Extensible registry of Moveon's popular Indian cities.
 * Adding a new city here automatically surfaces it across the location modal,
 * hero city search, Browse Rentals dropdown, and city recommendations.
 */
export const POPULAR_CITIES: readonly CityConfig[] = [
  {
    id: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    stateCode: 'TN',
    stateAbbr: 'TN',
    lat: 13.0827,
    lng: 80.2707,
    aliases: ['Madras', 'Tambaram', 'Ambattur', 'Avadi'],
    landmarkId: 'chennai',
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    state: 'Karnataka',
    stateCode: 'KA',
    stateAbbr: 'KA',
    lat: 12.9716,
    lng: 77.5946,
    aliases: ['Bangalore', 'Bengaluru Urban'],
    landmarkId: 'bengaluru',
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    stateCode: 'TG',
    stateAbbr: 'TS',
    lat: 17.385,
    lng: 78.4867,
    aliases: ['Secunderabad', 'HITEC City'],
    landmarkId: 'hyderabad',
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    stateCode: 'MH',
    stateAbbr: 'MH',
    lat: 19.076,
    lng: 72.8777,
    aliases: ['Bombay', 'Navi Mumbai', 'Thane'],
    landmarkId: 'mumbai',
  },
  {
    id: 'delhi-ncr',
    name: 'Delhi-NCR',
    state: 'Delhi',
    stateCode: 'DL',
    stateAbbr: 'NCR',
    lat: 28.6139,
    lng: 77.209,
    aliases: ['Delhi', 'New Delhi', 'Gurugram', 'Gurgaon', 'Noida', 'Faridabad', 'Ghaziabad'],
    landmarkId: 'delhi',
  },
  {
    id: 'coimbatore',
    name: 'Coimbatore',
    state: 'Tamil Nadu',
    stateCode: 'TN',
    stateAbbr: 'TN',
    lat: 11.0168,
    lng: 76.9558,
    aliases: ['Kovai', 'Pollachi'],
    landmarkId: 'coimbatore',
  },
  {
    id: 'madurai',
    name: 'Madurai',
    state: 'Tamil Nadu',
    stateCode: 'TN',
    stateAbbr: 'TN',
    lat: 9.9252,
    lng: 78.1198,
    landmarkId: 'madurai',
  },
  {
    id: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    stateCode: 'MH',
    stateAbbr: 'MH',
    lat: 18.5204,
    lng: 73.8567,
    aliases: ['Pimpri-Chinchwad'],
    landmarkId: 'pune',
  },
  {
    id: 'ahmedabad',
    name: 'Ahmedabad',
    state: 'Gujarat',
    stateCode: 'GJ',
    stateAbbr: 'GJ',
    lat: 23.0225,
    lng: 72.5714,
    aliases: ['Gandhinagar'],
    landmarkId: 'ahmedabad',
  },
  {
    id: 'kochi',
    name: 'Kochi',
    state: 'Kerala',
    stateCode: 'KL',
    stateAbbr: 'KL',
    lat: 9.9312,
    lng: 76.2673,
    aliases: ['Cochin', 'Ernakulam'],
    landmarkId: 'kochi',
  },
] as const;

export const DEFAULT_CITY = 'Chennai';

const CITY_RECOMMENDATIONS: Record<string, CityRecommendation> = {
  Chennai: {
    city: 'Chennai',
    headline: 'High demand across OMR tech corridors, Anna Nagar & Besant Nagar',
    hotspots: ['OMR Navalur IT Belt', 'Anna Nagar', 'Besant Nagar', 'Guindy Industrial Estate'],
    recommendedFormat: '14–16ft Self-Propelled Food Truck or Espresso Cart',
    demandNote: 'Ideal for evening street food concepts, weekday IT park lunches, and weekend beach pop-ups.',
    eventHighlight: 'College fests in Guindy & Taramani plus IT park food festivals along OMR.',
  },
  Bengaluru: {
    city: 'Bengaluru',
    headline: 'Active tech-park & weekend brewery popup circuits across Bengaluru',
    hotspots: ['Whitefield ITPL', 'Indiranagar', 'Koramangala', 'Electronic City'],
    recommendedFormat: '15ft Gourmet Bistro Truck or Specialty Beverage Cart',
    demandNote: 'Strong demand for specialty coffee, Asian bowls, and craft burger pilots near tech campuses.',
    eventHighlight: 'Tech summit catering, Whitefield campus fests, and curated weekend markets.',
  },
  Hyderabad: {
    city: 'Hyderabad',
    headline: 'Prime evening & corporate campus demand around HITEC City & Jubilee Hills',
    hotspots: ['HITEC City', 'Gachibowli', 'Jubilee Hills', 'Madhapur'],
    recommendedFormat: '16ft Twin-Hatch Mobile Trailer or Grill Truck',
    demandNote: 'High throughput kitchens perform strongly for late-evening biryani, shawarma, and mocktail pop-ups.',
    eventHighlight: 'HITEX exhibitions, Gachibowli tech fests, and destination wedding counters.',
  },
  Mumbai: {
    city: 'Mumbai',
    headline: 'Compact high-margin street formats built for Bandra, BKC & Powai',
    hotspots: ['Bandra West', 'BKC', 'Powai', 'Lower Parel'],
    recommendedFormat: 'Compact Beverage Cart or 12ft City-maneuverable Truck',
    demandNote: 'Compact footprints unlock dense commercial plazas, film sets, and weekend promenades.',
    eventHighlight: 'Film & media production catering, MMRDA exhibitions, and Powai college fests.',
  },
  'Delhi-NCR': {
    city: 'Delhi-NCR',
    headline: 'Multi-hub deployments across CyberHub, Noida campuses & South Delhi',
    hotspots: ['Gurugram CyberHub', 'Noida Sector 62', 'Hauz Khas', 'Aerocity'],
    recommendedFormat: '16ft Heavy-Duty Trailer or Insulated Winter-Ready Truck',
    demandNote: 'Large-format trucks and twin-window trailers excel at DLF corporate plazas and weekend melas.',
    eventHighlight: 'Pragati Maidan trade expos, university fests, and NCR winter food festivals.',
  },
  Coimbatore: {
    city: 'Coimbatore',
    headline: 'Fast-growing student & commercial markets in RS Puram & Peelamedu',
    hotspots: ['RS Puram', 'Race Course Road', 'Peelamedu', 'Avinashi Road'],
    recommendedFormat: 'Compact Street Food Cart or 12ft Express Trailer',
    demandNote: 'Popular for evening snacks, millet kitchens, and college-corridor trial runs.',
    eventHighlight: 'CODISSIA trade fairs, engineering college fests, and textile expo pop-ups.',
  },
  Madurai: {
    city: 'Madurai',
    headline: 'Evening heritage & campus circuits across KK Nagar & Anna Nagar',
    hotspots: ['KK Nagar', 'Anna Nagar', 'Bypass Road', 'Mattuthavani'],
    recommendedFormat: 'Coffee & Beverage Cart or Compact Catering Trailer',
    demandNote: 'Evening footfall strongly favors traditional tiffin, jigarthanda, beverage carts, and snack counters.',
    eventHighlight: 'Temple festival pop-ups, wedding receptions, and regional trade fairs.',
  },
  Pune: {
    city: 'Pune',
    headline: 'Campus & IT-park hotspots across Hinjewadi, Viman Nagar & Kothrud',
    hotspots: ['Hinjewadi Phase 1–3', 'Viman Nagar', 'Baner', 'Koregaon Park'],
    recommendedFormat: 'Bistro Food Truck or Specialty Chai & Coffee Cart',
    demandNote: 'Youth-heavy evening markets in Baner and Viman Nagar offer strong 30-day pilot economics.',
    eventHighlight: 'MIT/COEP college festivals, Magarpatta corporate days, and weekend flea markets.',
  },
  Ahmedabad: {
    city: 'Ahmedabad',
    headline: 'Vibrant night-bazaar culture across Sindhu Bhavan & SG Highway',
    hotspots: ['Sindhu Bhavan Road', 'SG Highway', 'Prahlad Nagar', 'Manek Chowk Corridor'],
    recommendedFormat: 'Twin-Burner Street Cart or Illuminated Serving Truck',
    demandNote: 'Late-evening family dining crowds favor fast-turnaround street carts and cold dessert trailers.',
    eventHighlight: 'Navratri grounds, Riverfront food fests, and university cultural nights.',
  },
  Kochi: {
    city: 'Kochi',
    headline: 'Coastal promenade & Infopark demand across Kakkanad & Marine Drive',
    hotspots: ['Kakkanad Infopark', 'Edappally', 'Fort Kochi', 'Panampilly Nagar'],
    recommendedFormat: 'Coastal-Grade Stainless Cart or Café Food Truck',
    demandNote: 'High appeal for specialty coffee, seafood grills, and evening burger trucks near Infopark.',
    eventHighlight: 'Biennale pop-ups, Marine Drive waterfront fairs, and corporate family days.',
  },
};

export function findPopularCityConfig(cityName: string): CityConfig | undefined {
  const normalized = cityName.trim().toLowerCase();
  if (!normalized) return undefined;
  return POPULAR_CITIES.find(
    (c) =>
      c.name.toLowerCase() === normalized ||
      c.id === normalized ||
      c.aliases?.some((alias) => alias.toLowerCase() === normalized),
  );
}

export function normalizeCitySelection(rawCityName: string): string {
  const matched = findPopularCityConfig(rawCityName);
  return matched ? matched.name : rawCityName.trim();
}

export function getCityRecommendation(cityName: string, stateName?: string): CityRecommendation {
  const normalized = normalizeCitySelection(cityName);
  const preset = CITY_RECOMMENDATIONS[normalized];
  if (preset) return preset;

  const regionLabel = stateName ? `${normalized}, ${stateName}` : normalized;
  return {
    city: normalized,
    headline: `Explore mobile kitchen deployments and delivery options for ${regionLabel}`,
    hotspots: [`${normalized} Central Market`, 'Commercial & Tech Corridors', 'Local College & Event Grounds'],
    recommendedFormat: 'Modular Food Cart or Pan-India Deliverable Trailer',
    demandNote: `Launching in ${normalized}? Moveon coordinates verified owner handovers and hub-to-city delivery from our nearest Tamil Nadu or regional partner fleet.`,
    eventHighlight: `Corporate days, weddings, and public exhibitions across ${regionLabel}.`,
  };
}

export function getCityStateBadge(cityName: string, fallbackDetail?: string): string {
  const popular = findPopularCityConfig(cityName);
  if (popular) return popular.stateAbbr;
  if (fallbackDetail) {
    const parts = fallbackDetail.split(',').map((part) => part.trim());
    if (parts.length >= 2) {
      return parts[1].replace(/\s*·.*$/, '').slice(0, 14);
    }
  }
  return 'India';
}
