import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { VehicleCard } from '../components/VehicleCard';
import { VEHICLES } from '../data/marketplaceData';

export function HomePage() {
  const navigate = useNavigate();
  const [location, setLocation] = useState('Chennai');
  const [vehicleType, setVehicleType] = useState('All');
  const [duration, setDuration] = useState('Daily');

  const featuredVehicles = VEHICLES.slice(0, 4);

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
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased">
      <Navbar activeSection="home" />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-surface-low border-b border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6 flex flex-col gap-6">
                <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary-container">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    verified
                  </span>
                  <span className="text-label-sm" data-design-text-token="label-sm">
                    Chennai &amp; Tamil Nadu&apos;s Vehicle Rental Marketplace
                  </span>
                </div>
                <h1
                  className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface text-balance"
                  data-design-text-token="display-lg"
                >
                  Your Food Business Starts Here.
                </h1>
                <p className="text-body-lg text-on-surface-variant max-w-prose text-pretty" data-design-text-token="body-lg">
                  Rent food trucks, carts and trailers. Launch your food business or take your next event on the road –
                  without the heavy upfront investment.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to="/browse"
                    data-component-id="button-primary"
                    data-component-type="button"
                    data-component-variant="primary"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-primary-hover"
                  >
                    <span data-design-text-token="label-lg">Explore Rentals</span>
                  </Link>
                  <Link
                    to="/list-vehicle"
                    data-component-id="button-accent"
                    data-component-type="button"
                    data-component-variant="accent"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-accent text-on-accent font-label text-label-lg transition-opacity duration-state-change hover:opacity-90"
                  >
                    <span data-design-text-token="label-lg">List Your Vehicle &amp; Earn</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-xl overflow-hidden border border-outline-variant shadow-md bg-surface">
                  <img
                    src="/images/hero_food_truck.jpg"
                    alt="Modern custom matte forest-green food truck parked in an urban Chennai plaza"
                    className="w-full aspect-[16/10] object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Prominent Search Panel */}
            <form
              id="hero-search-form"
              onSubmit={handleHeroSearch}
              className="mt-10 bg-surface rounded-xl border border-outline-variant shadow-sm p-4 lg:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end"
            >
              <div className="lg:col-span-4 flex flex-col gap-1.5">
                <label htmlFor="hero-location" className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                  Location
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-primary pointer-events-none" aria-hidden="true">
                    location_on
                  </span>
                  <select
                    id="hero-location"
                    name="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 rounded-DEFAULT bg-surface-low border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <option value="Chennai">Chennai</option>
                    <option value="Coimbatore">Coimbatore</option>
                    <option value="Madurai">Madurai</option>
                    <option value="Trichy">Trichy</option>
                    <option value="All">All Tamil Nadu</option>
                  </select>
                </div>
              </div>

              <div className="lg:col-span-3 flex flex-col gap-1.5">
                <label htmlFor="hero-type" className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                  Vehicle Type
                </label>
                <select
                  id="hero-type"
                  name="type"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="w-full px-4 py-3 rounded-DEFAULT bg-surface-low border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="All">All Vehicles</option>
                  <option value="Food Truck">Food Truck</option>
                  <option value="Food Cart">Food Cart</option>
                  <option value="Food Trailer">Food Trailer</option>
                </select>
              </div>

              <div className="lg:col-span-3 flex flex-col gap-1.5">
                <label htmlFor="hero-duration" className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                  Rental Duration
                </label>
                <select
                  id="hero-duration"
                  name="duration"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full px-4 py-3 rounded-DEFAULT bg-surface-low border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Event">Event</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <button
                  type="submit"
                  data-component-id="button-with-icon"
                  data-component-type="button"
                  data-component-variant="with-icon"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-primary-hover"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    search
                  </span>
                  <span data-design-text-token="label-lg">Search</span>
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Featured Rentals */}
        <section className="py-16 lg:py-20 bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface" data-design-text-token="headline-lg">
                  Featured Rentals
                </h2>
                <p className="text-body-lg text-on-surface-variant mt-2" data-design-text-token="body-lg">
                  Illustrative demo listings ready for commercial launches, street pop-ups, and events across Tamil Nadu.
                </p>
              </div>
              <Link to="/browse" className="inline-flex items-center gap-1.5 text-label-lg text-primary hover:underline shrink-0">
                <span data-design-text-token="label-lg">View all vehicles</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
              {featuredVehicles.map((v) => (
                <VehicleCard
                  key={v.id}
                  vehicle={v}
                  badgeTone={v.id === 'mobile-trailer' ? 'accent' : 'success'}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Browse by Category */}
        <section className="py-16 lg:py-20 bg-surface-low">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface" data-design-text-token="headline-lg">
                Browse by Category
              </h2>
              <p className="text-body-lg text-on-surface-variant mt-2" data-design-text-token="body-lg">
                Pick the vehicle format that matches your menu, crew size, and operating permit.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Link
                to="/browse?type=Food%20Truck"
                data-component-id="card-interactive"
                data-component-type="card"
                data-component-variant="interactive"
                className="group bg-surface rounded-xl border border-outline-variant overflow-hidden shadow-sm transition-all duration-state-change hover:border-primary hover:shadow-md flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-surface-container">
                  <img
                    src="/images/truck_urban_pro.jpg"
                    alt="Food Trucks category"
                    className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-105"
                  />
                </div>
                <div className="p-6 flex flex-col gap-3 flex-1 justify-between">
                  <div>
                    <h3 className="font-headline text-headline-md text-on-surface group-hover:text-primary" data-design-text-token="headline-md">
                      Food Trucks
                    </h3>
                    <p className="text-body-md text-on-surface-variant mt-1.5" data-design-text-token="body-md">
                      Self-propelled mobile kitchens equipped for full-scale street dining and multi-city pop-ups.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-label-lg text-primary mt-2" data-design-text-token="label-lg">
                    Explore Food Trucks
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </span>
                </div>
              </Link>

              <Link
                to="/browse?type=Food%20Cart"
                data-component-id="card-interactive"
                data-component-type="card"
                data-component-variant="interactive"
                className="group bg-surface rounded-xl border border-outline-variant overflow-hidden shadow-sm transition-all duration-state-change hover:border-primary hover:shadow-md flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-surface-container">
                  <img
                    src="/images/cart_street_food.jpg"
                    alt="Food Carts category"
                    className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-105"
                  />
                </div>
                <div className="p-6 flex flex-col gap-3 flex-1 justify-between">
                  <div>
                    <h3 className="font-headline text-headline-md text-on-surface group-hover:text-primary" data-design-text-token="headline-md">
                      Food Carts
                    </h3>
                    <p className="text-body-md text-on-surface-variant mt-1.5" data-design-text-token="body-md">
                      Agile, low-footprint carts ideal for specialty coffee, chaat, juices, and high-footfall markets.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-label-lg text-primary mt-2" data-design-text-token="label-lg">
                    Explore Food Carts
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </span>
                </div>
              </Link>

              <Link
                to="/browse?type=Food%20Trailer"
                data-component-id="card-interactive"
                data-component-type="card"
                data-component-variant="interactive"
                className="group bg-surface rounded-xl border border-outline-variant overflow-hidden shadow-sm transition-all duration-state-change hover:border-primary hover:shadow-md flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-surface-container">
                  <img
                    src="/images/trailer_mobile_kitchen.jpg"
                    alt="Food Trailers category"
                    className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-105"
                  />
                </div>
                <div className="p-6 flex flex-col gap-3 flex-1 justify-between">
                  <div>
                    <h3 className="font-headline text-headline-md text-on-surface group-hover:text-primary" data-design-text-token="headline-md">
                      Food Trailers
                    </h3>
                    <p className="text-body-md text-on-surface-variant mt-1.5" data-design-text-token="body-md">
                      High-capacity commercial kitchens built for festivals, IT parks, and long-term stationary setups.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-label-lg text-primary mt-2" data-design-text-token="label-lg">
                    Explore Food Trailers
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </span>
                </div>
              </Link>
            </div>
          </div>
        </section>

        {/* How Moveon Works */}
        <section id="how-it-works" className="py-16 lg:py-20 bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface" data-design-text-token="headline-lg">
                How Moveon Works
              </h2>
              <p className="text-body-lg text-on-surface-variant mt-2" data-design-text-token="body-lg">
                Go from menu concept to live service in three straightforward steps.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-surface-low rounded-xl p-6 border border-outline-variant flex flex-col gap-4">
                <div className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    travel_explore
                  </span>
                </div>
                <h3 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                  1. Explore
                </h3>
                <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                  Discover verified trucks, carts, and trailers filtered by city, kitchen equipment, and rental duration.
                </p>
              </div>

              <div className="bg-surface-low rounded-xl p-6 border border-outline-variant flex flex-col gap-4">
                <div className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    edit_document
                  </span>
                </div>
                <h3 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                  2. Enquire
                </h3>
                <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                  Submit your dates and business requirements. Our team coordinates availability and inspection with the owner.
                </p>
              </div>

              <div className="bg-surface-low rounded-xl p-6 border border-outline-variant flex flex-col gap-4">
                <div className="w-12 h-12 rounded-full bg-accent text-on-accent flex items-center justify-center">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    rocket_launch
                  </span>
                </div>
                <h3 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                  3. Launch
                </h3>
                <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                  Confirm your rental agreement, pick up your keys or schedule delivery, and start serving customers.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Why Choose Moveon? */}
        <section className="py-16 lg:py-20 bg-surface-low border-y border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-4">
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface" data-design-text-token="headline-lg">
                  Why Choose Moveon?
                </h2>
                <p className="text-body-lg text-on-surface-variant mt-3" data-design-text-token="body-lg">
                  Built to remove capital barriers for food founders and event teams across India.
                </p>
              </div>
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="bg-surface rounded-lg p-5 border border-outline-variant flex items-start gap-3.5">
                  <span className="material-symbols-outlined text-primary shrink-0 mt-0.5" aria-hidden="true">
                    savings
                  </span>
                  <div>
                    <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                      Lower startup investment
                    </h3>
                    <p className="text-body-md text-on-surface-variant mt-1" data-design-text-token="body-md">
                      Test your concept and location before committing ₹12L+ to a custom build.
                    </p>
                  </div>
                </div>
                <div className="bg-surface rounded-lg p-5 border border-outline-variant flex items-start gap-3.5">
                  <span className="material-symbols-outlined text-primary shrink-0 mt-0.5" aria-hidden="true">
                    verified_user
                  </span>
                  <div>
                    <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                      Verified vehicle owners
                    </h3>
                    <p className="text-body-md text-on-surface-variant mt-1" data-design-text-token="body-md">
                      Every listing undergoes ownership and equipment verification before going live.
                    </p>
                  </div>
                </div>
                <div className="bg-surface rounded-lg p-5 border border-outline-variant flex items-start gap-3.5">
                  <span className="material-symbols-outlined text-primary shrink-0 mt-0.5" aria-hidden="true">
                    calendar_month
                  </span>
                  <div>
                    <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                      Flexible rental durations
                    </h3>
                    <p className="text-body-md text-on-surface-variant mt-1" data-design-text-token="body-md">
                      Book for a weekend festival, a 30-day pilot, or a seasonal residency.
                    </p>
                  </div>
                </div>
                <div className="bg-surface rounded-lg p-5 border border-outline-variant flex items-start gap-3.5">
                  <span className="material-symbols-outlined text-primary shrink-0 mt-0.5" aria-hidden="true">
                    rv_hookup
                  </span>
                  <div>
                    <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                      Multiple vehicle options
                    </h3>
                    <p className="text-body-md text-on-surface-variant mt-1" data-design-text-token="body-md">
                      Compare compact beverage carts, full food trucks, and twin-hatch trailers.
                    </p>
                  </div>
                </div>
                <div className="bg-surface rounded-lg p-5 border border-outline-variant flex items-start gap-3.5 sm:col-span-2">
                  <span className="material-symbols-outlined text-primary shrink-0 mt-0.5" aria-hidden="true">
                    support_agent
                  </span>
                  <div>
                    <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                      Support throughout the rental process
                    </h3>
                    <p className="text-body-md text-on-surface-variant mt-1" data-design-text-token="body-md">
                      Dedicated Moveon coordination from enquiry and agreement to handover.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* For Vehicle Owners */}
        <section className="py-16 lg:py-20 bg-primary text-on-primary">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 flex flex-col gap-6">
                <h2
                  className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-primary text-balance"
                  data-design-text-token="headline-lg"
                >
                  Your Idle Food Truck Can Earn For You.
                </h2>
                <p className="text-body-lg text-primary-container text-pretty" data-design-text-token="body-lg">
                  Have an unused food truck, cart or trailer? List it on Moveon and turn your idle asset into an income source.
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <li className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-accent" aria-hidden="true">
                      check_circle
                    </span>
                    <span className="text-body-md" data-design-text-token="body-md">
                      Earn from unused vehicles
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-accent" aria-hidden="true">
                      check_circle
                    </span>
                    <span className="text-body-md" data-design-text-token="body-md">
                      Reach potential renters
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-accent" aria-hidden="true">
                      check_circle
                    </span>
                    <span className="text-body-md" data-design-text-token="body-md">
                      Manage rental enquiries
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-accent" aria-hidden="true">
                      check_circle
                    </span>
                    <span className="text-body-md" data-design-text-token="body-md">
                      Flexible rental availability
                    </span>
                  </li>
                </ul>
                <div>
                  <Link
                    to="/list-vehicle"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-accent text-on-accent font-label text-label-lg transition-opacity duration-state-change hover:opacity-90"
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
                    className="w-full aspect-[4/3] object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Event Rentals */}
        <section className="py-16 lg:py-20 bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 order-2 lg:order-1">
                <div className="rounded-xl overflow-hidden border border-outline-variant shadow-sm">
                  <img
                    src="/images/event_festival.jpg"
                    alt="Food trucks serving guests at an outdoor festival"
                    className="w-full aspect-[16/10] object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col gap-5">
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface" data-design-text-token="headline-lg">
                  Event Rentals
                </h2>
                <p className="text-body-lg text-on-surface-variant" data-design-text-token="body-lg">
                  Bring curated mobile kitchens and beverage carts directly to your venue.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <span
                    className="px-3.5 py-1.5 rounded-full bg-surface-low border border-outline-variant text-label-lg text-on-surface"
                    data-design-text-token="label-lg"
                  >
                    Corporate events
                  </span>
                  <span
                    className="px-3.5 py-1.5 rounded-full bg-surface-low border border-outline-variant text-label-lg text-on-surface"
                    data-design-text-token="label-lg"
                  >
                    College festivals
                  </span>
                  <span
                    className="px-3.5 py-1.5 rounded-full bg-surface-low border border-outline-variant text-label-lg text-on-surface"
                    data-design-text-token="label-lg"
                  >
                    Weddings
                  </span>
                  <span
                    className="px-3.5 py-1.5 rounded-full bg-surface-low border border-outline-variant text-label-lg text-on-surface"
                    data-design-text-token="label-lg"
                  >
                    Food festivals
                  </span>
                  <span
                    className="px-3.5 py-1.5 rounded-full bg-surface-low border border-outline-variant text-label-lg text-on-surface"
                    data-design-text-token="label-lg"
                  >
                    Private parties
                  </span>
                  <span
                    className="px-3.5 py-1.5 rounded-full bg-surface-low border border-outline-variant text-label-lg text-on-surface"
                    data-design-text-token="label-lg"
                  >
                    Exhibitions
                  </span>
                </div>
                <div className="pt-2">
                  <Link
                    to="/events"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-primary-hover"
                  >
                    <span data-design-text-token="label-lg">Find Vehicles for Events</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-16 lg:py-20 bg-surface-low border-t border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface" data-design-text-token="headline-lg">
                Trusted by Founders &amp; Owners
              </h2>
              <p className="text-body-lg text-on-surface-variant mt-2" data-design-text-token="body-lg">
                Stories from operators and vehicle partners across Tamil Nadu.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              <article className="bg-surface rounded-lg border border-outline-variant p-6 flex flex-col justify-between gap-4 h-full">
                <p className="text-body-md text-on-surface" data-design-text-token="body-md">
                  “Renting a truck in Adyar for 30 days let us validate our South Indian taco menu before investing in our own build.
                  Moveon handled the handover cleanly.”
                </p>
                <div className="pt-3 border-t border-outline-variant">
                  <p className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                    Arjun Krishnan
                  </p>
                  <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Founder, Madras Taco Co. · Chennai
                  </p>
                </div>
              </article>

              <article className="bg-surface rounded-lg border border-outline-variant p-6 flex flex-col justify-between gap-4 h-full">
                <p className="text-body-md text-on-surface" data-design-text-token="body-md">
                  “Our second trailer used to sit idle on weekdays. Through Moveon, we now book 12–15 days a month for corporate
                  lunches and college fests.”
                </p>
                <div className="pt-3 border-t border-outline-variant">
                  <p className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                    Meenakshi Sundaram
                  </p>
                  <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Fleet Owner · Coimbatore
                  </p>
                </div>
              </article>

              <article className="bg-surface rounded-lg border border-outline-variant p-6 flex flex-col justify-between gap-4 h-full">
                <p className="text-body-md text-on-surface" data-design-text-token="body-md">
                  “We booked three beverage and snack carts for our 3-day college cultural fest. Transparent pricing and zero
                  last-minute surprises.”
                </p>
                <div className="pt-3 border-t border-outline-variant">
                  <p className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                    Praveen Raj
                  </p>
                  <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Event Coordinator · Madurai
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="full" />
    </div>
  );
}
