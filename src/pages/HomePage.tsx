import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeroNavIcon } from '../components/HeroNavIcon';
import { HeroSlideshow } from '../components/HeroSlideshow';
import { Footer } from '../components/Footer';
import { SearchSelect, type SearchSelectOption } from '../components/SearchSelect';
import { VehicleCard } from '../components/VehicleCard';
import { VehicleCardSkeleton } from '../components/VehicleCardSkeleton';
import { POPULAR_CITIES, findPopularCityConfig, getCityRecommendation } from '../data/citiesData';
import { useCatalogue } from '../services/catalogue';
import { useLocationContext } from '../context/locationContextStore';
import { fetchCityMarketplaceData, type CityMarketplaceResult } from '../services/locationService';

const TRUST_FEATURES = [
  {
    title: 'Quick Setup',
    description: 'Get on the road in days',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13 2Z" />
      </svg>
    ),
  },
  {
    title: 'Verified Vehicles',
    description: 'Quality checked & trusted',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3L4.5 6.2V11.8C4.5 16.4 7.7 20.5 12 21.8C16.3 20.5 19.5 16.4 19.5 11.8V6.2L12 3Z"
        />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.2L11.1 14.3L15.3 10" />
      </svg>
    ),
  },
  {
    title: 'Flexible Rentals',
    description: 'Daily, weekly or monthly',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
        <path strokeLinecap="round" d="M8 3.2V6.5M16 3.2V6.5M3.5 9.8H20.5" />
      </svg>
    ),
  },
  {
    title: 'Dedicated Support',
    description: 'From search to handover',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4.5 13V11.5C4.5 7.4 7.9 4 12 4C16.1 4 19.5 7.4 19.5 11.5V13"
        />
        <rect x="3.5" y="12.5" width="3.5" height="5.5" rx="1.5" />
        <rect x="17" y="12.5" width="3.5" height="5.5" rx="1.5" />
        <path strokeLinecap="round" d="M17 18C16.2 19.6 14.5 20.5 12 20.5" />
      </svg>
    ),
  },
] as const;

const VEHICLE_CATEGORIES = [
  {
    title: 'Food Trucks',
    to: '/browse?type=Food%20Truck',
    image: '/images/truck_urban_pro.jpg',
    alt: 'Food Trucks category',
    description: 'Self-propelled mobile kitchens equipped for full-scale street dining and multi-city pop-ups.',
    cta: 'Explore Food Trucks',
  },
  {
    title: 'Food Carts',
    to: '/browse?type=Food%20Cart',
    image: '/images/cart_street_food.jpg',
    alt: 'Food Carts category',
    description: 'Agile, low-footprint carts ideal for specialty coffee, chaat, juices, and high-footfall markets.',
    cta: 'Explore Food Carts',
  },
  {
    title: 'Food Trailers',
    to: '/browse?type=Food%20Trailer',
    image: '/images/trailer_mobile_kitchen.jpg',
    alt: 'Food Trailers category',
    description: 'High-capacity commercial kitchens built for festivals, IT parks, and long-term stationary setups.',
    cta: 'Explore Food Trailers',
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: '1. Explore',
    icon: 'travel_explore',
    accent: false,
    description: 'Discover verified trucks, carts, and trailers filtered by city, kitchen equipment, and rental duration.',
  },
  {
    step: '2. Enquire',
    icon: 'edit_document',
    accent: false,
    description: 'Submit your dates and business requirements. Our team coordinates availability and inspection with the owner.',
  },
  {
    step: '3. Launch',
    icon: 'rocket_launch',
    accent: true,
    description: 'Confirm your rental agreement, pick up your keys or schedule delivery, and start serving customers.',
  },
] as const;

const WHY_CHOOSE_ITEMS = [
  {
    icon: 'savings',
    title: 'Lower startup investment',
    description: 'Test your concept and location before committing ₹12L+ to a custom build.',
    spanWide: false,
  },
  {
    icon: 'verified_user',
    title: 'Verified vehicle owners',
    description: 'Every listing undergoes ownership and equipment verification before going live.',
    spanWide: false,
  },
  {
    icon: 'calendar_month',
    title: 'Flexible rental durations',
    description: 'Book for a weekend festival, a 30-day pilot, or a seasonal residency.',
    spanWide: false,
  },
  {
    icon: 'rv_hookup',
    title: 'Multiple vehicle options',
    description: 'Compare compact beverage carts, full food trucks, and twin-hatch trailers.',
    spanWide: false,
  },
  {
    icon: 'support_agent',
    title: 'Support throughout the rental process',
    description: 'Dedicated Moveon coordination from enquiry and agreement to handover.',
    spanWide: true,
  },
] as const;

const OWNER_BENEFITS = [
  'Earn from unused vehicles',
  'Reach potential renters',
  'Manage rental enquiries',
  'Flexible rental availability',
] as const;

const EVENT_TYPES = [
  'Corporate events',
  'College festivals',
  'Weddings',
  'Food festivals',
  'Private parties',
  'Exhibitions',
] as const;

const TESTIMONIALS = [
  {
    quote:
      '“Renting a truck in Adyar for 30 days let us validate our South Indian taco menu before investing in our own build. Moveon handled the handover cleanly.”',
    author: 'Arjun Krishnan',
    role: 'Founder, Madras Taco Co. · Chennai',
  },
  {
    quote:
      '“Our second trailer used to sit idle on weekdays. Through Moveon, we now book 12–15 days a month for corporate lunches and college fests.”',
    author: 'Meenakshi Sundaram',
    role: 'Fleet Owner · Coimbatore',
  },
  {
    quote:
      '“We booked three beverage and snack carts for our 3-day college cultural fest. Transparent pricing and zero last-minute surprises.”',
    author: 'Praveen Raj',
    role: 'Event Coordinator · Madurai',
  },
] as const;

const VEHICLE_TYPE_OPTIONS: readonly SearchSelectOption[] = [
  {
    value: 'All',
    label: 'All Vehicles',
    description: 'Trucks, carts & trailers',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4L4 8.5L12 13L20 8.5L12 4Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 12.5L12 17L20 12.5" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16.5L12 21L20 16.5" />
      </svg>
    ),
  },
  {
    value: 'Food Truck',
    label: 'Food Truck',
    description: 'Self-propelled mobile kitchens',
    badge: 'Popular',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 7H14V16H3V7Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M14 10H18.2L21 13V16H14V10Z" />
        <circle cx="7.5" cy="17.2" r="1.8" />
        <circle cx="17.5" cy="17.2" r="1.8" />
      </svg>
    ),
  },
  {
    value: 'Food Cart',
    label: 'Food Cart',
    description: 'Compact street & kiosk carts',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 9H17V15H4V9Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 9L5 5H16L18 9" />
        <circle cx="8" cy="17.5" r="1.7" />
        <circle cx="14.5" cy="17.5" r="1.7" />
      </svg>
    ),
  },
  {
    value: 'Food Trailer',
    label: 'Food Trailer',
    description: 'Towable commercial event rigs',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
        <rect x="4" y="7" width="14" height="9" rx="2" />
        <path strokeLinecap="round" d="M18 14H21" />
        <circle cx="11" cy="17.5" r="1.7" />
      </svg>
    ),
  },
];

const DURATION_OPTIONS: readonly SearchSelectOption[] = [
  {
    value: 'Daily',
    label: 'Daily',
    description: 'Flexible short-term rate',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="8" />
        <path strokeLinecap="round" d="M12 7.5V12L15 13.8" />
      </svg>
    ),
  },
  {
    value: 'Weekly',
    label: 'Weekly',
    description: '7-day pop-up & launch rate',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
        <rect x="4" y="5.5" width="16" height="14" rx="2.5" />
        <path strokeLinecap="round" d="M8.5 3.5V6.5M15.5 3.5V6.5M4 10H20" />
      </svg>
    ),
  },
  {
    value: 'Monthly',
    label: 'Monthly',
    description: '30+ days fleet plan',
    badge: 'Best value',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
        <rect x="4" y="5.5" width="16" height="14" rx="2.5" />
        <path strokeLinecap="round" d="M8.5 3.5V6.5M15.5 3.5V6.5M4 10H20" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 14.2L11 16.2L15.2 12" />
      </svg>
    ),
  },
  {
    value: 'Event',
    label: 'Event',
    description: 'Fests, weddings & expos',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3.5L14.4 8.5L20 9.3L16 13.2L17 18.8L12 16.1L7 18.8L8 13.2L4 9.3L9.6 8.5L12 3.5Z"
        />
      </svg>
    ),
  },
];

const CITY_PIN_ICON = (
  <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 20.5C12 20.5 18 14.8 18 10A6 6 0 1 0 6 10C6 14.8 12 20.5 12 20.5Z"
    />
    <circle cx="12" cy="10" r="2.1" />
  </svg>
);

const PAN_INDIA_ICON = (
  <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
    <circle cx="12" cy="12" r="8.5" />
    <path strokeLinecap="round" d="M3.8 12H20.2M12 3.5C14.4 6 15.6 8.9 15.6 12C15.6 15.1 14.4 18 12 20.5" />
    <path strokeLinecap="round" d="M12 3.5C9.6 6 8.4 8.9 8.4 12C8.4 15.1 9.6 18 12 20.5" />
  </svg>
);

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 17H2V5h12v12H9m5-8h4l4 5v3h-2m-6 0h2" />
      <circle cx="7" cy="17" r="2" /><circle cx="18" cy="17" r="2" />
    </svg>
  );
}

function HeroNavigation() {
  const { selectedCity, openLocationModal } = useLocationContext();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header className="hero-nav" onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    }}>
      <div className="hero-brand">
        <Link to="/"><img src="/images/moveon_logo_dark.png" alt="Moveon Motors" /></Link>
        <button type="button" aria-label={`Change selected city (currently ${selectedCity})`}
          onClick={() => { setOpen(false); openLocationModal(); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3"/>
          </svg>
          <span className="truncate">{selectedCity}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </div>
      <button className="hero-toggle lg:hidden" type="button" ref={toggle} aria-expanded={open}
        aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        aria-controls="hero-menu" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={open ? 'M5 5l14 14M5 19 19 5' : 'M3 6h18M3 12h18M3 18h18'} /></svg>
      </button>
      <nav id="hero-menu" className={open ? 'flex' : 'hidden lg:flex'} aria-label="Primary">
        <div className="hero-links">
          <div className="hero-group">
            <Link to="/browse"><HeroNavIcon name="rentals" />Explore Rentals</Link>
            <Link className="hero-extra" to="/browse">Search vehicles</Link>
          </div>
          <Link to="/about">
            <HeroNavIcon name="builds" />
            Custom Builds
          </Link>
          <Link to="/about">
            <HeroNavIcon name="team" />
            About Us
          </Link>
          <Link to="/contact">
            <HeroNavIcon name="contact" />
            Contact Us
          </Link>
        </div>
        <div className="hero-account">
          <Link to="/list-vehicle">List Your Vehicle</Link>
          <div className="hero-group">
            <Link to="/register">Get Started<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg></Link>
            <Link className="hero-extra" to="/login">Sign In</Link>
          </div>
        </div>
      </nav>
    </header>
  );
}

export function HomePage() {
  const {items: VEHICLES, message} = useCatalogue();
  const navigate = useNavigate();
  const { selectedCity, selectedState, openLocationModal } = useLocationContext();

  const [locationDraft, setLocationDraft] = useState<{ base: string; value: string } | null>(null);
  const [vehicleType, setVehicleType] = useState('All');
  const [duration, setDuration] = useState('Daily');
  const [cityData, setCityData] = useState<CityMarketplaceResult | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const isFirstFetchRef = useRef(true);

  const location = locationDraft?.base === selectedCity ? locationDraft.value : selectedCity;

  useEffect(() => {
    let cancelled = false;
    // Brief initial skeleton load on first mount; zero extra delay on city switches
    const delay = isFirstFetchRef.current ? 180 : 0;
    isFirstFetchRef.current = false;

    void fetchCityMarketplaceData(selectedCity, VEHICLES, selectedState, delay).then((result) => {
      if (cancelled) return;
      setCityData(result);
      setIsInitialLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [selectedCity, selectedState, VEHICLES]);

  const recommendation =
    cityData?.recommendation ?? getCityRecommendation(selectedCity, selectedState);
  const featuredVehicles = (cityData?.featuredVehicles ?? VEHICLES.slice(0, 3)).slice(0, 3);
  const hasExactCityMatches = cityData?.hasExactMatches ?? true;
  const isCustomCityOutsidePopular = !findPopularCityConfig(selectedCity);

  const locationOptions = useMemo<readonly SearchSelectOption[]>(() => {
    const items: SearchSelectOption[] = [];
    if (isCustomCityOutsidePopular) {
      items.push({
        value: selectedCity,
        label: selectedCity,
        description: selectedState || 'Selected city',
        badge: 'Active',
        icon: CITY_PIN_ICON,
      });
    }
    for (const c of POPULAR_CITIES) {
      items.push({
        value: c.name,
        label: c.name,
        description: c.state,
        badge: c.id === 'chennai' ? 'HQ Hub' : undefined,
        icon: CITY_PIN_ICON,
      });
    }
    items.push(
      {
        value: 'Trichy',
        label: 'Trichy',
        description: 'Tamil Nadu',
        icon: CITY_PIN_ICON,
      },
      {
        value: 'All',
        label: 'All Cities (Pan-India)',
        description: 'Browse all regional hubs',
        icon: PAN_INDIA_ICON,
      }
    );
    return items;
  }, [isCustomCityOutsidePopular, selectedCity, selectedState]);

  function handleHeroSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams({
      location,
      type: vehicleType,
      duration,
    });
    navigate(`/browse?${params.toString()}`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface-low text-on-surface font-body antialiased">
      <div className="home-hero">
        <HeroNavigation />
        <section className="hero-copy" aria-label="Launch your mobile food business">
          <div className="inline-flex items-center gap-2.5 self-start">
            <span className="w-6 h-px bg-[#B8F58A]/90 shrink-0" aria-hidden="true" />
            <span
              className="font-label text-[11px] font-semibold tracking-[0.14em] uppercase text-[#B8F58A]"
              data-design-text-token="label-sm"
            >
              FOOD VEHICLE RENTALS &amp; CUSTOM BUILDS
            </span>
          </div>

          <h1
            className="font-headline text-display-lg-mobile lg:text-display-lg text-white text-balance mt-2.5"
            data-design-text-token="display-lg"
          >
            Launch &amp; Grow Your
            <span className="block text-[#B8F58A] mt-0.5">Food Business</span>
          </h1>

          <p
            className="text-body-lg text-[#DCEAE2] max-w-[470px] text-pretty mt-3"
            data-design-text-token="body-lg"
          >
            Rent verified food trucks, carts and trailers or get a custom built vehicle for your brand — all in
            one place.
          </p>

          <div className="hero-actions">
            <Link
              to="/browse"
              data-component-id="button-primary"
              data-component-type="button"
              data-component-variant="primary"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#B8F58A] text-[#064B38] hover:bg-[#aae97a] font-label text-label-lg font-semibold transition-colors duration-state-change shadow-sm"
            >
              <TruckIcon />
              <span data-design-text-token="label-lg">Explore Rentals</span>
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="w-4 h-4"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10H15.5M11.5 6L15.5 10L11.5 14" />
              </svg>
            </Link>

            <Link
              to="/list-vehicle"
              data-component-id="button-secondary"
              data-component-type="button"
              data-component-variant="secondary"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-white/50 text-white hover:bg-white/10 font-label text-label-lg transition-colors duration-state-change"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M14 7a5 5 0 0 1 6-5l-3 3 2 2 3-3a5 5 0 0 1-6 6L6 21a2 2 0 0 1-3-3l11-10ZM3 2l4 2 1 3 4 4m2 2 7 6-2 2-7-7M3 2l1 4 3 2 4 4" />
              </svg>
              <span data-design-text-token="label-lg">List Your Vehicle</span>
            </Link>
          </div>

          {/* Hero Stats Row — bare outline icons with 2-line stacked text & subtle dividers */}
          <div className="hero-stats">
            <div className="inline-flex items-center gap-2.5">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-5 h-5 text-[#C6F28A] shrink-0"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7H14V16H3V7Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 10H18.2L21 13V16H14V10Z" />
                <circle cx="7.5" cy="17.2" r="1.8" />
                <circle cx="17.5" cy="17.2" r="1.8" />
              </svg>
              <div className="flex flex-col leading-tight">
                <strong className="font-headline font-bold text-[15px] text-white">500+</strong>
                <span className="text-[11.5px] text-[#DCEAE2]">Verified Vehicles</span>
              </div>
            </div>

            <span aria-hidden="true" className="hidden sm:block w-px h-7 bg-white/20" />

            <div className="inline-flex items-center gap-2.5">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-5 h-5 text-[#C6F28A] shrink-0"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <circle cx="9" cy="8.5" r="3" />
                <path strokeLinecap="round" d="M4 18.5C4 15.8 6.2 14 9 14C11.8 14 14 15.8 14 18.5" />
                <circle cx="16.5" cy="9.5" r="2.2" />
                <path strokeLinecap="round" d="M15.2 14.3C17.6 14.5 19.5 16.1 19.5 18.5" />
              </svg>
              <div className="flex flex-col leading-tight">
                <strong className="font-headline font-bold text-[15px] text-white">2,500+</strong>
                <span className="text-[11.5px] text-[#DCEAE2]">Business Owners</span>
              </div>
            </div>

            <span aria-hidden="true" className="hidden sm:block w-px h-7 bg-white/20" />

            <div className="inline-flex items-center gap-2.5">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-5 h-5 text-[#C6F28A] shrink-0"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 20.5C12 20.5 18 14.8 18 10A6 6 0 1 0 6 10C6 14.8 12 20.5 12 20.5Z"
                />
                <circle cx="12" cy="10" r="2.1" />
              </svg>
              <div className="flex flex-col leading-tight">
                <strong className="font-headline font-bold text-[15px] text-white">10+</strong>
                <span className="text-[11.5px] text-[#DCEAE2]">Cities</span>
              </div>
            </div>
          </div>
        </section>
        <HeroSlideshow />
      </div>

      <main className="flex-1 bg-surface-low">
        {/* Floating Overlapping Search Pill */}
        <div className="-mt-7 sm:-mt-8 relative z-30 max-w-[940px] mx-auto px-4 sm:px-6">
          <form
            id="hero-search-form"
            onSubmit={handleHeroSearch}
            className="bg-[#FCFBF8] rounded-2xl md:rounded-full shadow-[0_14px_34px_rgba(6,75,56,0.11)] border border-[#E5E8E2] p-2 sm:px-3.5 sm:py-2 grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-0 divide-y md:divide-y-0 md:divide-x divide-[#E3E7E1]"
          >
            {/* Location Field */}
            <div className="md:col-span-3 lg:col-span-4 px-1.5 py-0.5">
              <SearchSelect
                id="hero-location"
                name="location"
                label="Location"
                headerTitle="Select Rental City"
                value={location}
                options={locationOptions}
                onChange={(val) => setLocationDraft({ base: selectedCity, value: val })}
                searchable
                searchPlaceholder="Search city or state..."
                footerAction={{
                  label: 'Browse all Indian cities',
                  onClick: openLocationModal,
                }}
                leadingIcon={
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="w-[18px] h-[18px]"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 20.5C12 20.5 18 14.8 18 10A6 6 0 1 0 6 10C6 14.8 12 20.5 12 20.5Z"
                    />
                    <circle cx="12" cy="10" r="2.1" />
                  </svg>
                }
              />
            </div>

            {/* Vehicle Type Field */}
            <div className="md:col-span-3 px-1.5 py-0.5">
              <SearchSelect
                id="hero-type"
                name="type"
                label="Vehicle Type"
                headerTitle="Vehicle Category"
                value={vehicleType}
                options={VEHICLE_TYPE_OPTIONS}
                onChange={setVehicleType}
                leadingIcon={
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="w-[18px] h-[18px]"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4L4 8.5L12 13L20 8.5L12 4Z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 12.5L12 17L20 12.5" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16.5L12 21L20 16.5" />
                  </svg>
                }
              />
            </div>

            {/* Rental Duration Field */}
            <div className="md:col-span-3 px-1.5 py-0.5">
              <SearchSelect
                id="hero-duration"
                name="duration"
                label="Rental Duration"
                headerTitle="Rental Duration"
                value={duration}
                options={DURATION_OPTIONS}
                onChange={setDuration}
                align="right"
                leadingIcon={
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="w-[18px] h-[18px]"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
                    <path strokeLinecap="round" d="M8 3.2V6.5M16 3.2V6.5M3.5 9.8H20.5" />
                  </svg>
                }
              />
            </div>

            {/* Search Rentals Submit */}
            <div className="md:col-span-3 lg:col-span-2 md:pl-2.5 pt-1 md:pt-0">
              <button
                type="submit"
                data-component-id="button-with-icon"
                data-component-type="button"
                data-component-variant="with-icon"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#064B38] hover:bg-[#174C3C] text-white font-label text-label-lg font-semibold transition-colors duration-state-change shadow-sm whitespace-nowrap"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="w-4 h-4 shrink-0"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path strokeLinecap="round" d="M20 20L16.2 16.2" />
                </svg>
                <span data-design-text-token="label-lg">Search Rentals</span>
              </button>
            </div>
          </form>
        </div>

        {/* Trust Features Row */}
        <section aria-label="Platform highlights" className="py-3.5 lg:py-4">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x divide-[#E2E6DF]">
              {TRUST_FEATURES.map((item, idx) => (
                <div
                  key={item.title}
                  className={`flex items-center gap-3 ${idx === 0 ? 'lg:pr-5' : 'lg:px-5'}`}
                >
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#EAF4EC] border border-[#D4E6D8] text-[#174C3C] shrink-0">
                    {item.icon}
                  </span>
                  <div>
                    <h2 className="font-title text-title-md text-on-surface leading-snug" data-design-text-token="title-md">
                      {item.title}
                    </h2>
                    <p className="text-label-sm text-on-surface-variant font-normal" data-design-text-token="label-sm">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Rentals Section (3-Column Grid) */}
        <section className="pt-2 pb-10 bg-surface-low">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
              <div>
                <div className="inline-flex items-center gap-2 mb-2">
                  <span className="w-5 h-px bg-primary/70 shrink-0" aria-hidden="true" />
                  <span
                    className="text-label-sm uppercase tracking-[0.12em] text-primary font-semibold"
                    data-design-text-token="label-sm"
                  >
                    FEATURED RENTALS
                  </span>
                </div>
                <h2
                  className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface"
                  data-design-text-token="headline-lg"
                >
                  Popular Food Vehicles in {selectedCity}
                </h2>
                {!hasExactCityMatches && featuredVehicles.length > 0 && (
                  <p className="text-body-md text-on-surface-variant mt-1.5" data-design-text-token="body-md">
                    No local fleet units listed in {selectedCity} yet — showing top nearby deliverable vehicles across our
                    network.
                  </p>
                )}
              </div>

              <Link
                to={`/browse?location=${encodeURIComponent(selectedCity)}`}
                className="inline-flex items-center gap-1.5 text-label-lg text-primary hover:underline shrink-0"
              >
                <span data-design-text-token="label-lg">View All Rentals</span>
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  className="w-4 h-4"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10H15.5M11.5 6L15.5 10L11.5 14" />
                </svg>
              </Link>
            </div>

            {isInitialLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <VehicleCardSkeleton key={idx} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                {!featuredVehicles.length && <p role="status" className="col-span-full">{message}</p>}
                {featuredVehicles.map((v) => (
                  <VehicleCard
                    key={v.id}
                    vehicle={v}
                    badgeTone={v.id === 'mobile-trailer' ? 'accent' : 'success'}
                  />
                ))}
              </div>
            )}

            {/* City-Specific Market Insights */}
            <div className="mt-7 rounded-xl bg-surface border border-outline-variant p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-7 flex flex-col gap-1.5">
                <span className="text-label-sm text-primary uppercase tracking-wide font-semibold">
                  {selectedCity} Market Insights
                </span>
                <h3 className="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">
                  {recommendation.headline}
                </h3>
                <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                  {recommendation.demandNote}
                </p>
              </div>
              <div className="lg:col-span-5 flex flex-col gap-2">
                <p className="text-label-sm text-on-surface-variant">
                  Recommended format:{' '}
                  <span className="text-on-surface font-semibold">{recommendation.recommendedFormat}</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {recommendation.hotspots.map((spot) => (
                    <span
                      key={spot}
                      className="px-2.5 py-1 rounded-full bg-surface-low border border-outline-variant text-label-sm text-on-surface"
                    >
                      {spot}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Browse by Category */}
        <section className="py-8 lg:py-10 bg-surface border-t border-outline-variant">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6">
              <h2
                className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface"
                data-design-text-token="headline-lg"
              >
                Browse by Category
              </h2>
              <p className="text-body-lg text-on-surface-variant mt-1.5" data-design-text-token="body-lg">
                Pick the vehicle format that matches your menu, crew size, and operating permit.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {VEHICLE_CATEGORIES.map((category) => (
                <Link
                  key={category.title}
                  to={category.to}
                  data-component-id="card-interactive"
                  data-component-type="card"
                  data-component-variant="interactive"
                  className="group bg-surface-low rounded-xl border border-outline-variant overflow-hidden shadow-sm transition-all duration-state-change hover:border-primary hover:shadow-md flex flex-col"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-surface-container">
                    <img
                      src={category.image}
                      alt={category.alt}
                      className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5 flex flex-col gap-2.5 flex-1 justify-between">
                    <div>
                      <h3
                        className="font-headline text-headline-md text-on-surface group-hover:text-primary"
                        data-design-text-token="headline-md"
                      >
                        {category.title}
                      </h3>
                      <p className="text-body-md text-on-surface-variant mt-1" data-design-text-token="body-md">
                        {category.description}
                      </p>
                    </div>
                    <span
                      className="inline-flex items-center gap-1.5 text-label-lg text-primary mt-1"
                      data-design-text-token="label-lg"
                    >
                      {category.cta}
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* How Moveon Works */}
        <section id="how-it-works" className="py-8 lg:py-10 bg-surface-low border-t border-outline-variant">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-6">
              <h2
                className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface"
                data-design-text-token="headline-lg"
              >
                How Moveon Works
              </h2>
              <p className="text-body-lg text-on-surface-variant mt-1.5" data-design-text-token="body-lg">
                Go from menu concept to live service in three straightforward steps.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="bg-surface rounded-xl p-5 border border-outline-variant flex flex-col gap-3"
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      item.accent ? 'bg-accent text-on-accent' : 'bg-primary text-on-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {item.icon}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                    {item.step}
                  </h3>
                  <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why Choose Moveon? */}
        <section className="py-8 lg:py-10 bg-surface border-t border-outline-variant">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-4">
                <h2
                  className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface"
                  data-design-text-token="headline-lg"
                >
                  Why Choose Moveon?
                </h2>
                <p className="text-body-lg text-on-surface-variant mt-2" data-design-text-token="body-lg">
                  Built to remove capital barriers for food founders and event teams across India.
                </p>
              </div>
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {WHY_CHOOSE_ITEMS.map((item) => (
                  <div
                    key={item.title}
                    className={`bg-surface-low rounded-lg p-4 border border-outline-variant flex items-start gap-3 ${
                      item.spanWide ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <span className="material-symbols-outlined text-primary shrink-0 mt-0.5" aria-hidden="true">
                      {item.icon}
                    </span>
                    <div>
                      <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                        {item.title}
                      </h3>
                      <p className="text-body-md text-on-surface-variant mt-0.5" data-design-text-token="body-md">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* For Vehicle Owners */}
        <section className="py-8 lg:py-10 bg-primary text-on-primary">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 flex flex-col gap-5">
                <h2
                  className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-primary text-balance"
                  data-design-text-token="headline-lg"
                >
                  Your Idle Food Truck Can Earn For You.
                </h2>
                <p className="text-body-lg text-primary-container text-pretty" data-design-text-token="body-lg">
                  Have an unused food truck, cart or trailer? List it on Moveon and turn your idle asset into an income
                  source.
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {OWNER_BENEFITS.map((benefit) => (
                    <li key={benefit} className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-accent text-[20px]" aria-hidden="true">
                        check_circle
                      </span>
                      <span className="text-body-md" data-design-text-token="body-md">
                        {benefit}
                      </span>
                    </li>
                  ))}
                </ul>
                <div>
                  <Link
                    to="/list-vehicle"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg transition-opacity duration-state-change hover:opacity-90"
                  >
                    <span data-design-text-token="label-lg">List Your Vehicle</span>
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-6">
                <div className="rounded-xl overflow-hidden shadow-lg">
                  <img
                    src="/images/owner_food_truck.jpg"
                    alt="Verified food truck owner standing beside their vehicle"
                    className="w-full aspect-[16/10] object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Event Rentals */}
        <section className="py-8 lg:py-10 bg-surface">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 order-2 lg:order-1">
                <div className="rounded-xl overflow-hidden border border-outline-variant shadow-sm">
                  <img
                    src="/images/event_festival.jpg"
                    alt="Food trucks serving guests at an outdoor festival"
                    className="w-full aspect-[16/10] object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col gap-4">
                <h2
                  className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface"
                  data-design-text-token="headline-lg"
                >
                  Event Rentals in {selectedCity}
                </h2>
                <p className="text-body-lg text-on-surface-variant" data-design-text-token="body-lg">
                  {recommendation.eventHighlight}
                </p>
                <div className="flex flex-wrap gap-2">
                  {EVENT_TYPES.map((eventType) => (
                    <span
                      key={eventType}
                      className="px-3 py-1 rounded-full bg-surface-low border border-outline-variant text-label-lg text-on-surface"
                      data-design-text-token="label-lg"
                    >
                      {eventType}
                    </span>
                  ))}
                </div>
                <div className="pt-1">
                  <Link
                    to="/events"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-primary-hover"
                  >
                    <span data-design-text-token="label-lg">Find Vehicles for Events</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials — blends cleanly on bg-surface-low into Footer */}
        <section className="py-8 lg:py-10 bg-surface-low border-t border-outline-variant">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6">
              <h2
                className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface"
                data-design-text-token="headline-lg"
              >
                Trusted by Founders &amp; Owners
              </h2>
              <p className="text-body-lg text-on-surface-variant mt-1.5" data-design-text-token="body-lg">
                Stories from operators and vehicle partners across Tamil Nadu.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {TESTIMONIALS.map((item) => (
                <article
                  key={item.author}
                  className="bg-surface rounded-lg border border-outline-variant p-5 flex flex-col justify-between gap-4 h-full"
                >
                  <p className="text-body-md text-on-surface" data-design-text-token="body-md">
                    {item.quote}
                  </p>
                  <div className="pt-3 border-t border-outline-variant">
                    <p className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                      {item.author}
                    </p>
                    <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                      {item.role}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer variant="full" />
    </div>
  );
}
