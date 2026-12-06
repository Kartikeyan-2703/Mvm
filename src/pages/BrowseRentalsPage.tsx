import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { VehicleCard } from '../components/VehicleCard';
import { VEHICLES } from '../data/marketplaceData';

export function BrowseRentalsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const location = searchParams.get('location') || 'All';
  const vehicleType = searchParams.get('type') || 'All';
  const duration = searchParams.get('duration') || 'All';

  const [maxPrice, setMaxPrice] = useState(5000);
  const [reqGenerator, setReqGenerator] = useState(false);
  const [reqWater, setReqWater] = useState(false);
  const [reqElectrical, setReqElectrical] = useState(false);
  const [reqChiller, setReqChiller] = useState(false);
  const [reqEvent, setReqEvent] = useState(false);
  const [tier, setTier] = useState('All');
  const [sortBy, setSortBy] = useState('recommended');

  function updateQueryParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  function resetFilters() {
    setSearchParams({}, { replace: true });
    setMaxPrice(5000);
    setReqGenerator(false);
    setReqWater(false);
    setReqElectrical(false);
    setReqChiller(false);
    setReqEvent(false);
    setTier('All');
    setSortBy('recommended');
  }

  const filteredVehicles = useMemo(() => {
    const result = VEHICLES.filter((v) => {
      if (location !== 'All' && v.city !== location) return false;
      if (vehicleType !== 'All' && v.type !== vehicleType) return false;
      if (duration !== 'All' && !v.durations.includes(duration as 'Daily' | 'Weekly' | 'Monthly' | 'Event')) {
        return false;
      }
      if (v.daily > maxPrice) return false;
      if (reqGenerator && !v.generator) return false;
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
  }, [location, vehicleType, duration, maxPrice, reqGenerator, reqWater, reqElectrical, reqChiller, reqEvent, tier, sortBy]);

  return (
    <div className="min-h-screen flex flex-col bg-surface-low text-on-surface font-body antialiased">
      <Navbar activeSection="browse" />

      <main className="flex-1">
        {/* Top Search Bar Banner */}
        <section className="bg-surface border-b border-outline-variant py-8 lg:py-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
            <div>
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface" data-design-text-token="headline-lg">
                Find Your Perfect Food Vehicle
              </h1>
              <p className="text-body-lg text-on-surface-variant mt-1" data-design-text-token="body-lg">
                Compare verified food trucks, carts, and mobile kitchen trailers across Chennai and Tamil Nadu.
              </p>
            </div>

            <div className="bg-surface-low rounded-xl border border-outline-variant p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-4 flex flex-col gap-1">
                <label htmlFor="top-location" className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                  Location
                </label>
                <select
                  id="top-location"
                  value={location}
                  onChange={(e) => updateQueryParam('location', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="All">All Tamil Nadu</option>
                  <option value="Chennai">Chennai</option>
                  <option value="Coimbatore">Coimbatore</option>
                  <option value="Madurai">Madurai</option>
                  <option value="Trichy">Trichy</option>
                </select>
              </div>
              <div className="lg:col-span-4 flex flex-col gap-1">
                <label htmlFor="top-type" className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                  Vehicle Type
                </label>
                <select
                  id="top-type"
                  value={vehicleType}
                  onChange={(e) => updateQueryParam('type', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="All">All Vehicle Types</option>
                  <option value="Food Truck">Food Truck</option>
                  <option value="Food Cart">Food Cart</option>
                  <option value="Food Trailer">Food Trailer</option>
                </select>
              </div>
              <div className="lg:col-span-4 flex flex-col gap-1">
                <label htmlFor="top-duration" className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                  Rental Duration
                </label>
                <select
                  id="top-duration"
                  value={duration}
                  onChange={(e) => updateQueryParam('duration', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="All">Any Duration</option>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Event">Event</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Main Sidebar + Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Sidebar Filters */}
            <aside className="lg:col-span-3 bg-surface rounded-xl border border-outline-variant p-5 flex flex-col gap-6">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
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
              <div className="flex flex-col gap-3 pt-4 border-t border-outline-variant">
                <h3 className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Equipment &amp; Utilities
                </h3>
                <label className="flex items-center gap-2.5 cursor-pointer">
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
              <div className="flex flex-col gap-2 pt-4 border-t border-outline-variant">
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
            <div className="lg:col-span-9 flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface rounded-xl border border-outline-variant px-5 py-3.5">
                <p id="results-count" className="text-body-md text-on-surface font-medium" data-design-text-token="body-md">
                  Showing {filteredVehicles.length} verified vehicle{filteredVehicles.length === 1 ? '' : 's'}
                </p>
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

              {filteredVehicles.length > 0 ? (
                <div id="vehicle-grid" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
                  {filteredVehicles.map((v) => (
                    <VehicleCard key={v.id} vehicle={v} badgeTone="success" />
                  ))}
                </div>
              ) : (
                <div
                  id="empty-state"
                  className="bg-surface rounded-xl border border-outline-variant p-12 text-center flex flex-col items-center gap-3"
                >
                  <span className="material-symbols-outlined text-display-lg text-outline" aria-hidden="true">
                    search_off
                  </span>
                  <h3 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                    No vehicles match those filters
                  </h3>
                  <p className="text-body-md text-on-surface-variant max-w-md" data-design-text-token="body-md">
                    Try expanding your location to All Tamil Nadu or clearing one of the equipment filters.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-2 px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg"
                  >
                    <span data-design-text-token="label-lg">Reset Filters</span>
                  </button>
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
