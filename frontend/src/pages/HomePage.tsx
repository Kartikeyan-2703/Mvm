import {useDirectory} from '../services/directory'
import { MobileNavigation } from '../components/MobileNavigation';
import { RentalStartDate } from '../components/RentalStartDate';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { WorkflowIcon } from '../components/icons/WorkflowIcon';
import { AboutMoveon } from '../components/AboutMoveon';
import { SectionCurve } from '../components/SectionCurve';
import { MarketInsights } from '../components/MarketInsights';
import { HeroNavIcon } from '../components/HeroNavIcon';
import { HeroSlideshow } from '../components/HeroSlideshow';
import { Footer } from '../components/Footer';
import { SearchSelect, type SearchSelectOption } from '../components/SearchSelect';
import { VehicleCard } from '../components/VehicleCard';
import { VehicleCardSkeleton } from '../components/VehicleCardSkeleton';
import { getCityRecommendation } from '../../../shared/citiesData';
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

const WORKFLOW_STEPS = [
  {
    step: 'Explore',
    icon: 'explore',
    description: 'Discover verified trucks, carts, and trailers filtered by city, kitchen equipment, and rental duration.',
  },
  {
    step: 'Enquire',
    icon: 'enquire',
    description: 'Submit your dates and business requirements. Our team coordinates availability and inspection with the owner.',
  },
  {
    step: 'Launch',
    icon: 'launch',
    description: 'Confirm your rental agreement, pick up your keys or schedule delivery, and start serving customers.',
  },
] as const;

const WHY_CHOOSE_ITEMS = [
  {
    icon: 'savings',
    title: 'Lower startup investment',
    description: 'Test your concept and location before committing ₹12L+ to a custom build.',
  },
  {
    icon: 'verified',
    title: 'Verified vehicle owners',
    description: 'Every listing undergoes ownership and equipment verification before going live.',
  },
  {
    icon: 'calendar',
    title: 'Flexible rental durations',
    description: 'Book for a weekend festival, a 30-day pilot, or a seasonal residency.',
  },
  {
    icon: 'truck',
    title: 'Multiple vehicle options',
    description: 'Compare compact beverage carts, full food trucks, and twin-hatch trailers.',
  },
] as const;

const OWNER_BENEFITS = [
  'Earn from unused vehicles',
  'Reach potential renters',
  'Manage rental enquiries',
  'Flexible rental availability',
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
    label: 'Food Trucks',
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
    value: 'Food Trailer',
    label: 'Food Trailers',
    description: 'Towable commercial event rigs',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
        <rect x="4" y="7" width="14" height="9" rx="2" />
        <path strokeLinecap="round" d="M18 14H21" />
        <circle cx="11" cy="17.5" r="1.7" />
      </svg>
    ),
  },
  {
    value: 'Food Cart',
    label: 'Food Carts',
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
];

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
  return (
    <header>
      <MobileNavigation activeSection="home" />
      <div className="hero-nav">
        <div className="hero-brand">
          <Link to="/"><img src="/images/moveon_logo_dark.png" alt="Moveon Motors" /></Link>
          <button type="button" aria-label={`Change selected city (currently ${selectedCity})`}
            onClick={openLocationModal}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3"/>
            </svg>
            <span className="truncate">{selectedCity}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </button>
        </div>
        <nav id="hero-menu" className="flex" aria-label="Primary">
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
      </div>
    </header>
  );
}

const DURATION_OPTIONS: readonly SearchSelectOption[] = [
  { value: 'Daily', label: 'Days', description: 'By the day', symbol: '1D' },
  { value: 'Weekly', label: 'Weeks', description: 'By the week', symbol: '7D' },
  { value: 'Monthly', label: 'Months', description: 'By calendar month', symbol: '1M' },
].map(({ symbol, ...option }) => ({
  ...option,
  icon: <span className="text-xs font-headline font-bold">{symbol}</span>,
}));

function RentalQuantity() {
  const [quantity, setQuantity] = useState('1');
  const value = Number(quantity);
  const buttonStyle = 'grid size-8 md:size-7 place-items-center rounded-full text-primary hover:bg-primary hover:text-white disabled:text-primary/40 disabled:bg-transparent focus-visible:outline-primary transition-colors';

  function adjust(delta: number) {
    setQuantity(String(Math.min(999, Math.max(1, Math.round(value) + delta))));
  }

  return (
    <div className="flex shrink-0 items-center rounded-full bg-[#EAF3EC] ring-1 ring-inset ring-primary/15 focus-within:ring-primary">
      <button type="button" aria-label="Decrease rental duration" className={buttonStyle} disabled={value === 1} onClick={() => adjust(-1)}>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M3 8h10" />
        </svg>
      </button>
      <input
        id="hero-quantity"
        aria-label="Rental duration amount"
        name="quantity"
        type="number"
        inputMode="numeric"
        required
        min={1}
        max={999}
        step={1}
        value={quantity}
        onChange={event => setQuantity(event.target.value)}
        className="w-8 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none border-0 bg-transparent p-0 text-center text-base md:text-[13.5px] tabular-nums text-primary focus:ring-0"
      />
      <button type="button" aria-label="Increase rental duration" className={buttonStyle} disabled={value === 999} onClick={() => adjust(1)}>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M3 8h10M8 3v10" />
        </svg>
      </button>
    </div>
  );
}

export function HomePage() {
  const {items: VEHICLES, message} = useCatalogue();
  const navigate = useNavigate();
  const { selectedCity, selectedState } = useLocationContext();

  const [vehicleType, setVehicleType] = useState('All');
  const [cityData, setCityData] = useState<CityMarketplaceResult | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const isFirstFetchRef = useRef(true);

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
  const dir=useDirectory()
 const content=dir?.content
 const categories=dir?.options.filter(o=>o.group==='category')
 const types=categories?[VEHICLE_TYPE_OPTIONS[0],...categories.map(o=>o.label?{value:o.name,label:o.label}:VEHICLE_TYPE_OPTIONS.find(v=>v.value.toLowerCase()==='food '+o.name)||{value:o.name,label:o.name.replaceAll('_',' ')})]:VEHICLE_TYPE_OPTIONS
 const selected=VEHICLES.filter(v=>v.featured!=null&&v.city===selectedCity)
 const featuredVehicles = selected.length?selected.slice(0,3): (cityData?.featuredVehicles ?? VEHICLES.slice(0, 3)).slice(0, 3);
  const hasExactCityMatches = cityData?.hasExactMatches ?? true;
  const [duration, setDuration] = useState('Daily');

  function handleHeroSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const params = new URLSearchParams({
      type: vehicleType,
      startDate: String(form.get('startDate')),
      quantity: String(form.get('quantity')),
      duration: String(form.get('duration')),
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
            {content?.Homepage?.text||'Rent verified food trucks, carts and trailers or get a custom built vehicle for your brand — all in one place.'}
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
        <HeroSlideshow image={content?.Homepage?.image}/>
      </div>

      <main className="flex-1 bg-surface-low">
        {/* Floating Overlapping Search Pill */}
        <div className="-mt-7 sm:-mt-8 relative z-30 max-w-[940px] mx-auto px-4 sm:px-6">
          <form
            id="hero-search-form"
            onSubmit={handleHeroSearch}
            className="bg-[#FCFBF8] rounded-2xl md:rounded-full shadow-[0_14px_34px_rgba(6,75,56,0.11)] border border-[#E5E8E2] p-2 sm:px-3.5 sm:py-2 grid grid-cols-1 md:grid-cols-[1fr_1fr_1.12fr_auto] items-center gap-2 md:gap-0 divide-y md:divide-y-0 md:divide-x divide-[#E3E7E1]"
          >
            {/* Vehicle Type Field */}
            <div className="min-w-0 px-1.5 py-0.5">
              <SearchSelect
                id="hero-type"
                name="type"
                label="Vehicle Type"
                headerTitle="Vehicle Category"
                value={vehicleType}
                options={types}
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

            <RentalStartDate />

            <div role="group" aria-labelledby="hero-duration-label" className="flex items-center gap-2.5 min-w-0 px-4 md:px-2 lg:px-3 py-1.5 md:py-0.5">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="w-[18px] h-[18px] shrink-0 text-primary md:hidden min-[860px]:block" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="9" />
                <path strokeLinecap="round" d="M12 7v5l3.5 2" />
              </svg>
              <div className="flex-1 min-w-0">
                <span id="hero-duration-label" className="block text-[11px] font-medium text-on-surface-variant leading-tight">Rental Duration</span>
                <div className="flex items-center gap-2 mt-1 text-[13.5px] font-bold text-[#18221D]">
                  <RentalQuantity />
                  <SearchSelect
                    id="hero-duration"
                    name="duration"
                    label="Rental duration unit"
                    headerTitle="Rental unit"
                    compact
                    align="right"
                    value={duration}
                    onChange={setDuration}
                    options={DURATION_OPTIONS}
                  />
                </div>
              </div>
            </div>

            <div className="md:pl-2.5 pt-2 md:pt-0">
              <button
                type="submit"
                data-component-id="button-with-icon"
                data-component-type="button"
                data-component-variant="with-icon"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 md:py-2.5 rounded-full bg-[#064B38] hover:bg-[#174C3C] text-white font-label text-label-lg font-semibold transition-colors duration-state-change shadow-sm whitespace-nowrap"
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
        <section className="pt-2 pb-6 lg:pb-8 bg-surface-low">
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

            <MarketInsights recommendation={{...recommendation,demandNote:dir?.cities.find(c=>c.name===selectedCity)?.description||recommendation.demandNote}} />
          </div>
        </section>

        <AboutMoveon />

        {/* How Moveon Works */}
        <section id="how-it-works" aria-labelledby="workflow-heading" className="mx-auto max-w-[1120px] bg-surface-low px-5 pb-8 pt-3 text-[#082b26] sm:px-8 lg:pb-9">
          <header className="text-center">
            <p className="flex items-center justify-center gap-3 text-xs font-extrabold uppercase tracking-[.1em] before:h-px before:w-9 before:bg-primary after:h-px after:w-9 after:bg-primary">
              How Moveon Works
            </p>
            <h2 id="workflow-heading" className="mt-2 text-balance font-headline text-[clamp(24px,2.5vw,30px)] font-bold leading-tight tracking-tight">
              From Idea to the Road in 3 Simple Steps
            </h2>
            <p className="mt-2 text-balance text-[15px] font-medium text-on-surface-variant lg:text-base">
              {content?.['How It Works']?.text||'Go from menu concept to live service in three straightforward steps.'}
            </p>
          </header>

          <ol className="mt-7 grid md:grid-cols-3 md:gap-10 lg:mt-8 lg:grid-cols-[1fr_1.14fr_1fr] lg:[--step-size:clamp(68px,6.4vw,80px)]">
            {WORKFLOW_STEPS.map((item, index) => (
              <li key={item.step} className="relative flex gap-4 pb-8 last:pb-0 md:flex-col md:items-center md:gap-3 md:pb-0 md:text-center lg:flex-row lg:items-start lg:gap-3 lg:text-left">
                <span className="grid size-16 shrink-0 place-items-center rounded-full bg-[#edf4dc] text-primary md:size-20 lg:mt-2 lg:size-[var(--step-size)]">
                  <WorkflowIcon name={item.icon} />
                </span>
                <div>
                  <h3 className="font-headline text-[20px] font-bold leading-tight tracking-tight">
                    <span className="block text-[28px] leading-none">{String(index + 1).padStart(2, '0')}</span>
                    {item.step}
                  </h3>
                  <p className="mt-1.5 text-pretty text-sm lg:text-[13px] font-medium leading-[1.48] text-on-surface-variant">{item.description}</p>
                </div>
                {index < WORKFLOW_STEPS.length - 1 && (
                  <span aria-hidden="true" className="absolute bottom-0 left-8 top-16 grid w-px place-items-center bg-[#bfd8aa] md:-right-20 md:left-auto md:top-10 md:h-px md:w-[120px] lg:-right-10 lg:top-[calc(var(--step-size)/2+0.5rem)] lg:w-10">
                    <svg viewBox="0 0 24 24" fill="none" className="absolute size-6 rotate-90 rounded-full bg-surface-low text-[#348334] md:rotate-0 lg:size-5">
                      <circle cx="12" cy="12" r="11" stroke="#85bf63" strokeWidth="1.4" />
                      <path d="m10 8 4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                )}
              </li>
            ))}
          </ol>
        </section>

        {/* Why Choose Moveon? */}
        <section aria-labelledby="why-heading" className="mx-auto max-w-[1120px] bg-surface-low px-5 text-[#082b26] sm:px-8">
          <div className="grid gap-6 border-t border-outline-variant py-8 lg:grid-cols-[35%_1fr] lg:gap-0 lg:py-9">
            <header className="self-center lg:pr-6">
              <p className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-[.06em] before:h-px before:w-9 before:bg-primary">
                Why Choose Moveon?
              </p>
              <h2 id="why-heading" className="mt-3 font-headline text-[clamp(24px,2.65vw,31px)] font-bold leading-[1.12] tracking-tight">
                Built for <span className="block text-[#30842e]">Food Entrepreneurs</span>
              </h2>
              <p className="mt-3 text-pretty text-[15px] font-medium text-on-surface-variant">
                Built to remove capital barriers for food founders and event teams across India.
              </p>
              <p className="mt-3 text-[13px] leading-normal text-on-surface-variant">
                <strong className="block text-primary">Support throughout the rental process</strong>
                Dedicated Moveon coordination from enquiry and agreement to handover.
              </p>
            </header>
            <ul className="grid md:grid-cols-2 md:gap-x-10 lg:border-l lg:border-outline-variant lg:pl-6 lg:py-3">
              {WHY_CHOOSE_ITEMS.map((item) => (
                <li key={item.title} className="relative flex items-start gap-3 border-b border-outline-variant py-4 first:pt-0 last:border-0 last:pb-0 md:odd:after:absolute md:odd:after:inset-y-0 md:odd:after:-right-5 md:odd:after:w-px md:odd:after:bg-outline-variant md:[&:nth-child(2)]:pt-0 md:[&:nth-child(3)]:border-0 md:[&:nth-child(3)]:pb-0">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#edf4dc] text-primary">
                    <WorkflowIcon name={item.icon} />
                  </span>
                  <div>
                    <h3 className="font-headline text-[15px] font-bold leading-tight tracking-tight">{item.title}</h3>
                    <p className="mt-1 text-pretty text-sm font-medium leading-[1.45] text-on-surface-variant lg:text-[13px]">{item.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* For Vehicle Owners */}
        <section className="bg-primary text-on-primary">
          <SectionCurve />
          <div className="max-w-[1120px] mx-auto px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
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
                <div className="rounded-2xl overflow-hidden">
                  <img
                    src="/images/owner_food_truck.jpg"
                    alt="Verified food truck owner standing beside their vehicle"
                    className="w-full aspect-[16/10] object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
          <SectionCurve inverted />
        </section>

        {/* Testimonials — blends cleanly on bg-surface-low into Footer */}
        <section className="pt-6 pb-8 lg:pb-10 bg-surface-low">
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
