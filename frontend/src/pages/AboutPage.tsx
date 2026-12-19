import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useLocationContext } from '../context/locationContextStore';

export function AboutPage() {
  const { selectedCity } = useLocationContext();

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased">
      <Navbar activeSection="about" />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-surface-low border-b border-outline-variant py-8 lg:py-11">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 flex flex-col gap-4">
              <span
                className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-label-sm"
                data-design-text-token="label-sm"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  precision_manufacturing
                </span>
                Moveon Motors · Chennai &amp; Expanding Across India
              </span>
              <h1
                className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface text-balance"
                data-design-text-token="display-lg"
              >
                Building &amp; Renting Commercial Kitchens on Wheels.
              </h1>
              <p className="text-body-lg text-on-surface-variant text-pretty" data-design-text-token="body-lg">
                Moveon Motors brings together custom mobile-kitchen fabrication and verified vehicle rentals so food founders
                and event teams in {selectedCity} and across India can launch faster with lower upfront capital.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/browse"
                  className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover transition-colors"
                >
                  <span data-design-text-token="label-lg">Explore Rentals</span>
                </Link>
                <Link
                  to="/contact"
                  className="px-5 py-2.5 rounded-full border border-outline-variant bg-surface text-on-surface text-label-lg hover:bg-surface-container transition-colors"
                >
                  <span data-design-text-token="label-lg">Talk to Our Team</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-outline-variant shadow-md bg-surface">
                <img
                  src="/images/moveon_builds_workshop.jpg"
                  alt="Moveon Motors custom food truck fabrication workshop"
                  className="w-full aspect-[16/10] object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Two Core Pillars: Rentals + Custom Builds */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-11 grid grid-cols-1 md:grid-cols-2 gap-6">
          <article className="bg-surface rounded-2xl border border-outline-variant overflow-hidden shadow-sm flex flex-col">
            <div className="aspect-[16/9] bg-surface-container overflow-hidden">
              <img
                src="/images/moveon_rentals_fleet.jpg"
                alt="Verified food trucks and trailers available for rent on Moveon"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 sm:p-5 flex flex-col gap-3 flex-1 justify-between">
              <div className="flex flex-col gap-2">
                <span className="text-label-sm text-primary uppercase tracking-wide font-semibold">
                  Moveon Rentals
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Flexible Fleet Access &amp; Owner Earnings
                </h2>
                <p className="text-body-md text-on-surface-variant">
                  Compare inspected food trucks, compact beverage carts, and dual-hatch trailers by city, onboard utilities, and
                  daily, weekly, monthly, or event durations—or list an idle vehicle to generate monthly rental revenue.
                </p>
              </div>
              <Link to="/list-vehicle" className="text-label-lg text-primary hover:underline inline-flex items-center gap-1 pt-2">
                <span>List your vehicle</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>
          </article>

          <article className="bg-surface rounded-2xl border border-outline-variant overflow-hidden shadow-sm flex flex-col">
            <div className="aspect-[16/9] bg-surface-container overflow-hidden">
              <img
                src="/images/owner_food_truck.jpg"
                alt="Custom kitchen setup and vehicle exterior handover"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 sm:p-5 flex flex-col gap-3 flex-1 justify-between">
              <div className="flex flex-col gap-2">
                <span className="text-label-sm text-warning uppercase tracking-wide font-semibold">
                  Moveon Builds
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Custom Manufacturing &amp; Interior Fabrication
                </h2>
                <p className="text-body-md text-on-surface-variant">
                  When a founder is ready to own, our workshop engineers bespoke SS-304 commercial kitchens, electrical/LPG
                  routing, water tanks, exhaust hoods, and custom exterior branding built around your exact menu workflow.
                </p>
              </div>
              <Link to="/contact" className="text-label-lg text-primary hover:underline inline-flex items-center gap-1 pt-2">
                <span>Request a custom build consultation</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>
          </article>
        </section>
      </main>

      <Footer variant="full" />
    </div>
  );
}
