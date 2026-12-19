import {useDirectory} from '../services/directory'
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { VehicleCard } from '../components/VehicleCard';
import { useCatalogue } from '../services/catalogue';
import { useLocationContext } from '../context/locationContextStore';

const rentalUnits = {
  Daily: { label: 'day', rate: 'daily' },
  Weekly: { label: 'week', rate: 'weekly' },
  Monthly: { label: 'month', rate: 'monthly' },
} as const;

export function BrowseRentalsPage() {
  const {items: VEHICLES, message} = useCatalogue();
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedCity, openLocationModal } = useLocationContext();

  const location = searchParams.get('location') ?? selectedCity;
  const vehicleType = searchParams.get('type') || 'All';
  const duration = searchParams.get('duration') || 'All';
  const date = searchParams.get('startDate') ?? '';
  const startDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date))
    && new Date(date).toISOString().slice(0, 10) === date ? date : '';
  const quantity = Number(searchParams.get('quantity'));
  const period = startDate && Number.isInteger(quantity) && quantity >= 1 && quantity <= 999
    && Object.hasOwn(rentalUnits, duration) ? rentalUnits[duration as keyof typeof rentalUnits] : null;

  const [maxPrice, setMaxPrice] = useState(5000);
  const [reqGenerator, setReqGenerator] = useState(false);
  const [reqWater, setReqWater] = useState(false);
  const [reqElectrical, setReqElectrical] = useState(false);
  const [reqChiller, setReqChiller] = useState(false);
  const [reqEvent, setReqEvent] = useState(false);
  const directory=useDirectory()
 const [equipment,setEquipment]=useState('')
  const [tier, setTier] = useState('All');
  const [sortBy, setSortBy] = useState('recommended');

  function updateQueryParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value === 'All' && key !== 'location') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  function resetFilters() {
    setSearchParams({ location: 'All' }, { replace: true });
    setMaxPrice(5000);
    setReqGenerator(false);
    setReqWater(false);
    setReqElectrical(false);
    setReqChiller(false);
    setReqEvent(false);
    setTier('All');setEquipment('');
    setSortBy('recommended');
  }

  const filteredVehicles = useMemo(() => {
    const result = VEHICLES.filter((v) => {
      if (location !== 'All' && v.city !== location) return false;
      if (vehicleType !== 'All' && v.type !== vehicleType) return false;
      if (startDate && startDate < v.availableFromDate) return false;
      if (duration !== 'All' && !v.durations.includes(duration as 'Daily' | 'Weekly' | 'Monthly' | 'Event')) {
        return false;
      }
      if (maxPrice < 5000 && (!Number.isFinite(v.daily) || v.daily > maxPrice)) return false;
      if (tier !== 'All' && !Number.isFinite(v.daily)) return false;
      if (reqGenerator && !v.generator) return false;
      if(equipment&&!v.specs.some(s=>s.title.toLowerCase()===equipment.replaceAll('_',' ')))return false;
      if (reqWater && !v.water) return false;
      if (reqElectrical && !v.electrical) return false;
      if (reqChiller && !v.chiller) return false;
      if (reqEvent && !v.eventReady) return false;
      if (tier === 'budget' && v.daily >= 1500) return false;
      if (tier === 'mid' && (v.daily < 1500 || v.daily > 2800)) return false;
      if (tier === 'pro' && v.daily <= 2800) return false;
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...result].sort((a, b) => a.daily - b.daily);
    }
    if (sortBy === 'price-desc') {
      return [...result].sort((a, b) => b.daily - a.daily);
    }
    if (sortBy === 'recent') {
      return [...result].sort((a, b) => b.addedOrder - a.addedOrder);
    }
    return result;
  }, [VEHICLES, location, vehicleType, startDate, duration, maxPrice, reqGenerator, reqWater, reqElectrical, reqChiller, reqEvent, tier, sortBy,equipment]);

  return (
    <div className="min-h-screen flex flex-col bg-surface-low text-on-surface font-body antialiased">
      <Navbar activeSection="browse" />

      <main className="flex-1">
        {/* Top Search Bar Banner */}
        <section className="bg-surface border-b border-outline-variant py-6 lg:py-8">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-4">
            <div>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface" data-design-text-token="headline-lg">
                Find Your Perfect Food Vehicle
              </h1>
              <p className="text-body-lg text-on-surface-variant mt-1" data-design-text-token="body-lg">
                Compare verified food trucks, carts, and mobile kitchen trailers across Chennai and Tamil Nadu.
              </p>
              {period && (
                <p className="mt-2 text-body-md text-primary font-semibold">
                  {vehicleType === 'All' ? 'All Vehicles' : vehicleType + 's'} · {quantity} {period.label}{quantity > 1 ? 's' : ''} from{' '}
                  <time dateTime={startDate}>
                    {new Date(startDate).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'UTC' })}
                  </time>
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Main Sidebar + Grid */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar Filters */}
            <aside className="lg:col-span-3 bg-surface rounded-xl border border-outline-variant p-4 sm:p-5 flex flex-col gap-5">
              <div className="flex items-center justify-between pb-2.5 border-b border-outline-variant">
                <h2 className="font-title text-title-lg text-on-surface" data-design-text-token="title-lg">
                  Filters
                </h2>
                <button type="button" onClick={resetFilters} className="text-label-sm text-primary hover:underline">
                  <span data-design-text-token="label-sm">Reset all</span>
                </button>
              </div>

              {/* Max Daily Price */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="filter-price" className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                    Max Daily Rate
                  </label>
                  <span id="price-display" className="text-label-sm text-primary tabular-nums" data-design-text-token="label-sm">
                    Up to ₹{maxPrice.toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  id="filter-price"
                  type="range"
                  min={800}
                  max={5000}
                  step={200}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(parseInt(e.target.value, 10))}
                  className="w-full accent-primary"
                />
                <div className="flex justify-between text-label-sm text-on-surface-variant tabular-nums">
                  <span data-design-text-token="label-sm">₹800</span>
                  <span data-design-text-token="label-sm">₹5,000+</span>
                </div>
              </div>

              {/* Equipment & Setup Checkboxes */}
              <div className="flex flex-col gap-2.5 pt-3.5 border-t border-outline-variant">
                <h3 className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Equipment &amp; Utilities
                </h3>
                {directory&&<select className="w-full rounded-lg border-outline-variant text-sm" aria-label="Equipment" value={equipment} onChange={e=>setEquipment(e.target.value)}><option value="">All equipment</option>{directory.options.filter(o=>o.group!=='category').map(o=><option value={o.name} key={o.name}>{o.label||o.name.replaceAll('_',' ')}</option>)}</select>}<label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    id="flt-generator"
                    checked={reqGenerator}
                    onChange={(e) => setReqGenerator(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                    Generator available
                  </span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    id="flt-water"
                    checked={reqWater}
                    onChange={(e) => setReqWater(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                    Water setup (sink &amp; tank)
                  </span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    id="flt-electrical"
                    checked={reqElectrical}
                    onChange={(e) => setReqElectrical(e.target.checked)}
                    className="rounded text-primary focus:ring-2 focus:ring-primary"
                  />
                  <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                    Electrical setup (3-phase / 16A)
                  </span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    id="flt-chiller"
                    checked={reqChiller}
                    onChange={(e) => setReqChiller(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                    Commercial refrigerator
                  </span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    id="flt-event"
                    checked={reqEvent}
                    onChange={(e) => setReqEvent(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                    Event rental availability
                  </span>
                </label>
              </div>

              {/* Rate Tier */}
              <div className="flex flex-col gap-2 pt-3.5 border-t border-outline-variant">
                <h3 className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Rate Tier
                </h3>
                <select
                  id="flt-tier"
                  value={tier}
                  onChange={(e) => setTier(e.target.value)}
                  className="w-full px-3 py-2 rounded-DEFAULT bg-surface-low border border-outline-variant text-body-md text-on-surface"
                >
                  <option value="All">Any budget tier</option>
                  <option value="budget">Budget (Under ₹1,500/day)</option>
                  <option value="mid">Standard (₹1,500 – ₹2,800/day)</option>
                  <option value="pro">Commercial Pro (₹2,800+/day)</option>
                </select>
              </div>
            </aside>

            {/* Right Listing Grid */}
            <div className="lg:col-span-9 flex flex-col gap-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface rounded-xl border border-outline-variant px-4 sm:px-5 py-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <p id="results-count" className="text-body-md text-on-surface font-medium" data-design-text-token="body-md">
                    Showing {filteredVehicles.length} verified vehicle{filteredVehicles.length === 1 ? '' : 's'}
                    {location !== 'All' ? ` in ${location}` : ''}
                  </p>
                  <button
                    type="button"
                    onClick={openLocationModal}
                    className="text-label-sm text-primary hover:underline"
                  >
                    Switch city
                  </button>
                </div>
                <div className="flex items-center gap-2.5">
                  <label htmlFor="sort-select" className="text-label-sm text-on-surface-variant shrink-0" data-design-text-token="label-sm">
                    Sort by:
                  </label>
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3 py-2 rounded-DEFAULT bg-surface-low border border-outline-variant text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <option value="recommended">Recommended</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="recent">Recently Added</option>
                  </select>
                </div>
              </div>

              {VEHICLES.length === 0 ? (
                <p role="status">{message}</p>
              ) : filteredVehicles.length > 0 ? (
                <div id="vehicle-grid" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
                  {filteredVehicles.map((v) => (
                    <VehicleCard
                      key={v.id}
                      vehicle={v}
                      badgeTone="success"
                      estimatedRent={period ? quantity * v[period.rate] : undefined}
                    />
                  ))}
                </div>
              ) : (
                <div
                  id="empty-state"
                  className="bg-surface rounded-xl border border-outline-variant p-8 sm:p-10 text-center flex flex-col items-center gap-3"
                >
                  <span className="material-symbols-outlined text-display-lg text-outline" aria-hidden="true">
                    search_off
                  </span>
                  <h3 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                    No direct vehicles listed in {location === 'All' ? 'your filters' : location}
                  </h3>
                  <p className="text-body-md text-on-surface-variant max-w-md" data-design-text-token="body-md">
                    {location !== 'All'
                      ? `No fleet units are currently stationed in ${location}. Expand to All Cities to view deliverable regional trucks, carts, and trailers.`
                      : 'Try expanding your location or clearing one of the equipment filters.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 mt-2">
                    {location !== 'All' && (
                      <button
                        type="button"
                        onClick={() => updateQueryParam('location', 'All')}
                        className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg"
                      >
                        <span data-design-text-token="label-lg">Show All Cities</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-5 py-2.5 rounded-full border border-outline-variant bg-surface-low text-on-surface text-label-lg"
                    >
                      <span data-design-text-token="label-lg">Reset Filters</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer variant="compact" />
    </div>
  );
}
