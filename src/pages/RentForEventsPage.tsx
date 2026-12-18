import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { getCityRecommendation } from '../data/citiesData';
import { useLocationContext } from '../context/locationContextStore';

const EVENT_CATEGORIES = [
  { icon: 'school', title: 'College festivals', description: 'High-throughput trucks & beverage carts' },
  { icon: 'apartment', title: 'Corporate events', description: 'Tech park pop-ups & team offsites' },
  { icon: 'favorite', title: 'Weddings', description: 'Artisanal coffee, dessert & chaat carts' },
  { icon: 'celebration', title: 'Private parties', description: 'Farmhouse gatherings & milestone birthdays' },
  { icon: 'festival', title: 'Food festivals', description: 'Multi-vendor trailers with onboard power' },
  { icon: 'storefront', title: 'Exhibitions', description: 'Trade fairs, auto expos & weekend markets' },
];

export function RentForEventsPage() {
  const { selectedCity, selectedState } = useLocationContext();
  const [cityDraft, setCityDraft] = useState<{ base: string; value: string } | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const eventCity = cityDraft?.base === selectedCity ? cityDraft.value : selectedCity;

  const recommendation = getCityRecommendation(selectedCity, selectedState);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased">
      <Navbar activeSection="events" />

      <main className="flex-1">
        {/* Hero Banner */}
        <section className="bg-surface-low border-b border-outline-variant py-8 lg:py-11">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 flex flex-col gap-4">
              <span
                className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-label-sm"
                data-design-text-token="label-sm"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  celebration
                </span>
                Curated Event Fleets · {selectedCity}
              </span>
              <h1
                className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface text-balance"
                data-design-text-token="display-lg"
              >
                Make Your Event Unforgettable.
              </h1>
              <p className="text-body-lg text-on-surface-variant text-pretty" data-design-text-token="body-lg">
                {recommendation.eventHighlight}
              </p>
              <div className="flex flex-wrap gap-3">
                <a href="#event-enquiry" className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover">
                  <span data-design-text-token="label-lg">Find Event Rentals</span>
                </a>
                <Link
                  to="/browse?duration=Event"
                  className="px-5 py-2.5 rounded-full border border-outline-variant bg-surface text-on-surface text-label-lg hover:bg-surface-container"
                >
                  <span data-design-text-token="label-lg">Browse Event Vehicles</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-outline-variant shadow-md">
                <img
                  src="/images/event_festival.jpg"
                  alt="Food trucks serving guests at an outdoor event"
                  className="w-full aspect-[16/10] object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Event Categories + Enquiry Form */}
        <section
          id="event-enquiry"
          className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-11 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div className="lg:col-span-5 flex flex-col gap-4">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface" data-design-text-token="headline-lg">
              Events We Power
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              {EVENT_CATEGORIES.map((cat) => (
                <div key={cat.title} className="p-3.5 sm:p-4 rounded-xl bg-surface-low border border-outline-variant flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary" aria-hidden="true">
                    {cat.icon}
                  </span>
                  <div>
                    <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                      {cat.title}
                    </h3>
                    <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                      {cat.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Event Enquiry Form */}
          <div className="lg:col-span-7 bg-surface rounded-xl border border-outline-variant shadow-sm p-4 sm:p-5">
            <h2 className="font-headline text-headline-md text-on-surface mb-1.5" data-design-text-token="headline-md">
              Request Event Vehicles
            </h2>
            <p className="text-body-md text-on-surface-variant mb-4" data-design-text-token="body-md">
              Share your event details and we will match you with available trucks, carts, or trailers.
            </p>

            <form id="event-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Your Name *
                </span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Divya Natarajan"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Phone Number *
                </span>
                <input
                  type="tel"
                  required
                  placeholder="+91 98400 12345"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Event Location *
                </span>
                <input
                  type="text"
                  required
                  value={eventCity}
                  onChange={(e) => setCityDraft({ base: selectedCity, value: e.target.value })}
                  placeholder="e.g. Guindy, Chennai"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Event Date *
                </span>
                <input
                  type="date"
                  required
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Event Type
                </span>
                <select className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <option>Corporate Event</option>
                  <option>College Festival</option>
                  <option>Wedding</option>
                  <option>Food Festival</option>
                  <option>Private Party</option>
                  <option>Exhibition</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Expected Audience
                </span>
                <select className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <option>Under 200 guests</option>
                  <option>200 – 500 guests</option>
                  <option>500 – 1,500 guests</option>
                  <option>1,500+ guests</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Vehicle Requirement
                </span>
                <select className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <option>1 Food Truck</option>
                  <option>2–3 Food Carts</option>
                  <option>1 Mobile Kitchen Trailer</option>
                  <option>Mixed Fleet (3+ Vehicles)</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Estimated Budget (₹)
                </span>
                <input
                  type="text"
                  placeholder="e.g. ₹25,000"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                  Additional Requirements
                </span>
                <textarea
                  rows={3}
                  placeholder="Generator power, water access, or specific cuisine equipment needed..."
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <div className="sm:col-span-2 pt-1.5">
                <button type="submit" className="w-full px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover transition-colors">
                  <span data-design-text-token="label-lg">Find Event Rentals</span>
                </button>
              </div>
            </form>

            {submitted && (import.meta.env.PROD ? (
              <p role="alert">Online event enquiries are unavailable. <Link to="/contact">Contact Moveon</Link></p>
            ) : (
              <div id="event-success" className="mt-4 p-4 rounded-xl bg-success-container text-on-success-container flex items-center gap-3">
                <span className="material-symbols-outlined shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <span className="text-body-md" data-design-text-token="body-md">
                  Event enquiry received! Our Chennai events coordinator will send vehicle options within 4 hours.
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer variant="compact" />
    </div>
  );
}
