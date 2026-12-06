import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { VEHICLES } from '../data/marketplaceData';

export function VehicleDetailsPage() {
  const { id } = useParams<{ id: string }>();
  return <VehicleDetailsContent key={id ?? 'urban-pro'} id={id} />;
}

function VehicleDetailsContent({ id }: { id?: string }) {
  const vehicle = VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [enquirySubmitted, setEnquirySubmitted] = useState(false);

  useEffect(() => {
    document.title = `${vehicle.title} — Vehicle Details | Moveon`;
  }, [vehicle.title]);

  const similarOrder = ['mobile-trailer', 'compact-cart', 'coffee-cart'];
  const similarVehicles =
    vehicle.id === 'urban-pro'
      ? similarOrder.map((sid) => VEHICLES.find((v) => v.id === sid)!).filter(Boolean)
      : VEHICLES.filter((v) => v.id !== vehicle.id).slice(0, 3);
  const photos = vehicle.gallery;

  function handleEnquiry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnquirySubmitted(true);
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased pb-24 lg:pb-0">
      <Navbar activeSection="details" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        {/* Breadcrumb & Title Header */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-label-sm text-on-surface-variant mb-4">
          <Link to="/" className="hover:text-primary">
            <span data-design-text-token="label-sm">Home</span>
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/browse" className="hover:text-primary">
            <span data-design-text-token="label-sm">Rentals</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-on-surface" data-design-text-token="label-sm">
            {vehicle.title}
          </span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span
                className="px-3 py-1 rounded-full bg-surface-low border border-outline-variant text-label-sm text-on-surface"
                data-design-text-token="label-sm"
              >
                {vehicle.type}
              </span>
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container text-label-sm"
                data-design-text-token="label-sm"
              >
                <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                  check_circle
                </span>
                Available Now
              </span>
            </div>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface" data-design-text-token="headline-lg">
              {vehicle.title}
            </h1>
            <p className="flex items-center gap-1.5 text-body-md text-on-surface-variant mt-1">
              <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                location_on
              </span>
              <span data-design-text-token="body-md">{vehicle.locationDetail}</span>
            </p>
          </div>
        </div>

        {/* 5-Photo Gallery */}
        <section className="relative grid grid-cols-1 md:grid-cols-4 gap-3 rounded-xl overflow-hidden mb-10">
          <div className="md:col-span-2 md:row-span-2 aspect-[4/3] md:aspect-auto md:h-[420px] bg-surface-container">
            <img
              id="gallery-main"
              src={photos[0].src}
              alt={photos[0].alt}
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => setLightboxIdx(0)}
            />
          </div>
          <div className="aspect-[4/3] md:h-[204px] bg-surface-container">
            <img
              src={photos[1].src}
              alt={photos[1].alt}
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => setLightboxIdx(1)}
            />
          </div>
          <div className="aspect-[4/3] md:h-[204px] bg-surface-container">
            <img
              src={photos[2].src}
              alt={photos[2].alt}
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => setLightboxIdx(2)}
            />
          </div>
          <div className="aspect-[4/3] md:h-[204px] bg-surface-container">
            <img
              src={photos[3].src}
              alt={photos[3].alt}
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => setLightboxIdx(3)}
            />
          </div>
          <div className="relative aspect-[4/3] md:h-[204px] bg-surface-container">
            <img
              src={photos[4].src}
              alt={photos[4].alt}
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => setLightboxIdx(4)}
            />
            <button
              type="button"
              onClick={() => setLightboxIdx(0)}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface text-on-surface border border-outline-variant shadow-sm text-label-sm hover:bg-surface-low"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                photo_library
              </span>
              <span data-design-text-token="label-sm">View all photos</span>
            </button>
          </div>
        </section>

        {/* Main Content + Sticky Enquiry Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 flex flex-col gap-10">
            {/* Vehicle Overview */}
            <section className="flex flex-col gap-4 pb-8 border-b border-outline-variant">
              <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                Vehicle Overview
              </h2>
              <p className="text-body-lg text-on-surface-variant text-pretty" data-design-text-token="body-lg">
                {vehicle.overview}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="bg-surface-low rounded-lg p-4 border border-outline-variant">
                  <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Dimensions
                  </p>
                  <p className="font-title text-title-md text-on-surface mt-1" data-design-text-token="title-md">
                    {vehicle.dimensions}
                  </p>
                </div>
                <div className="bg-surface-low rounded-lg p-4 border border-outline-variant">
                  <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Condition
                  </p>
                  <p className="font-title text-title-md text-on-surface mt-1" data-design-text-token="title-md">
                    {vehicle.condition}
                  </p>
                </div>
                <div className="bg-surface-low rounded-lg p-4 border border-outline-variant">
                  <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Suitable Business
                  </p>
                  <p className="font-title text-title-md text-on-surface mt-1" data-design-text-token="title-md">
                    {vehicle.suitableBusiness}
                  </p>
                </div>
              </div>
            </section>

            {/* Equipment & Specifications */}
            <section className="flex flex-col gap-4 pb-8 border-b border-outline-variant">
              <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                Equipment &amp; Specifications
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {vehicle.specs.map((spec) => (
                  <div key={spec.title} className="flex items-start gap-3 p-4 rounded-lg border border-outline-variant">
                    <span className="material-symbols-outlined text-primary" aria-hidden="true">
                      {spec.icon}
                    </span>
                    <div>
                      <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
                        {spec.title}
                      </h3>
                      <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                        {spec.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Rental Pricing & Availability */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-8 border-b border-outline-variant">
              <div className="bg-surface-low rounded-xl p-6 border border-outline-variant flex flex-col gap-3">
                <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                  Rental Pricing
                </h2>
                <div className="flex justify-between py-2 border-b border-outline-variant">
                  <span className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                    Daily rate
                  </span>
                  <span className="font-title text-title-md text-on-surface tabular-nums" data-design-text-token="title-md">
                    ₹{vehicle.daily.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-outline-variant">
                  <span className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                    Weekly rate
                  </span>
                  <span className="font-title text-title-md text-on-surface tabular-nums" data-design-text-token="title-md">
                    ₹{vehicle.weekly.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-outline-variant">
                  <span className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                    Monthly rate
                  </span>
                  <span className="font-title text-title-md text-on-surface tabular-nums" data-design-text-token="title-md">
                    ₹{vehicle.monthly.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                    Refundable security deposit
                  </span>
                  <span className="font-title text-title-md text-primary tabular-nums" data-design-text-token="title-md">
                    ₹{vehicle.deposit.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="bg-surface-low rounded-xl p-6 border border-outline-variant flex flex-col gap-3">
                <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                  Availability
                </h2>
                <div className="flex items-center gap-2 text-body-md text-on-surface">
                  <span className="material-symbols-outlined text-primary" aria-hidden="true">
                    event_available
                  </span>
                  <span data-design-text-token="body-md">Available from: {vehicle.availableFrom}</span>
                </div>
                <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                  Preferred durations:
                </p>
                <div className="flex flex-wrap gap-2">
                  {vehicle.preferredDurations.map((d) => (
                    <span
                      key={d}
                      className="px-3 py-1 rounded-full bg-surface border border-outline-variant text-label-sm"
                      data-design-text-token="label-sm"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Sticky Desktop Enquiry Card */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-surface rounded-xl border border-outline-variant shadow-md p-6 flex flex-col gap-5">
            <div className="flex items-baseline justify-between pb-4 border-b border-outline-variant">
              <div>
                <span className="font-headline text-headline-md text-on-surface tabular-nums" data-design-text-token="headline-md">
                  ₹{vehicle.daily.toLocaleString('en-IN')}
                </span>
                <span className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                  /day
                </span>
              </div>
              <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container text-label-sm" data-design-text-token="label-sm">
                Verified
              </span>
            </div>

            <form onSubmit={handleEnquiry} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                  Rental Duration
                </span>
                <select
                  id="enq-duration"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT bg-surface-low border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="Daily">Daily (₹{vehicle.daily.toLocaleString('en-IN')}/day)</option>
                  <option value="Weekly">Weekly (₹{vehicle.weekly.toLocaleString('en-IN')}/week)</option>
                  <option value="Monthly">Monthly (₹{vehicle.monthly.toLocaleString('en-IN')}/month)</option>
                  <option value="Event">Event Rental</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Start Date
                  </span>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-2.5 rounded-DEFAULT bg-surface-low border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    End Date
                  </span>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-2.5 rounded-DEFAULT bg-surface-low border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover transition-colors"
              >
                <span data-design-text-token="label-lg">Enquire Now</span>
              </button>

              <a
                href={`https://wa.me/919840012345?text=${encodeURIComponent(`Hi Moveon, I am interested in the ${vehicle.title} in ${vehicle.city}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 rounded-full bg-surface border border-outline-variant text-on-surface text-label-lg inline-flex items-center justify-center gap-2 hover:bg-surface-low transition-colors"
              >
                <span className="material-symbols-outlined text-primary text-title-md" aria-hidden="true">
                  chat
                </span>
                <span data-design-text-token="label-lg">WhatsApp Enquiry</span>
              </a>

              {enquirySubmitted && (
                <div id="enquiry-success" className="p-3.5 rounded-lg bg-success-container text-on-success-container text-body-md">
                  <span data-design-text-token="body-md">
                    Enquiry sent! Moveon will confirm availability with the owner within 2 hours.
                  </span>
                </div>
              )}
            </form>
          </aside>
        </div>

        {/* Similar Vehicles */}
        <section className="mt-16 pt-10 border-t border-outline-variant">
          <h2 className="font-headline text-headline-md text-on-surface mb-6" data-design-text-token="headline-md">
            Similar Vehicles Nearby
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {similarVehicles.map((sim) => (
              <article
                key={sim.id}
                className="bg-surface rounded-lg border border-outline-variant overflow-hidden shadow-sm flex flex-col justify-between"
              >
                <div className="aspect-[4/3] bg-surface-container overflow-hidden">
                  <img src={sim.image} alt={sim.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-5 flex flex-col gap-3">
                  <h3 className="font-title text-title-lg text-on-surface" data-design-text-token="title-lg">
                    {sim.title}
                  </h3>
                  <p className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                    {sim.city} · {sim.highlights.split(',').slice(0, 2).join(',')}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
                    <span className="font-headline text-title-lg tabular-nums" data-design-text-token="title-lg">
                      ₹{sim.daily.toLocaleString('en-IN')}/day
                    </span>
                    <Link to={`/vehicles/${sim.id}`} className="px-4 py-2 rounded-full bg-primary text-on-primary text-label-lg">
                      <span data-design-text-token="label-lg">View Details</span>
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Mobile Sticky Bottom Enquiry Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-outline-variant px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <p className="font-headline text-title-lg text-on-surface tabular-nums" data-design-text-token="title-lg">
            ₹{vehicle.daily.toLocaleString('en-IN')}
            <span className="text-label-sm font-normal text-on-surface-variant">/day</span>
          </p>
          <p className="text-label-sm text-primary" data-design-text-token="label-sm">
            Available Now
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a href="https://wa.me/919840012345" className="px-4 py-2.5 rounded-full border border-outline-variant text-label-lg text-on-surface">
            <span data-design-text-token="label-lg">WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg"
          >
            <span data-design-text-token="label-lg">Enquire Now</span>
          </button>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxIdx !== null && (
        <div
          id="lightbox"
          className="fixed inset-0 z-50 bg-on-surface/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close gallery"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-surface text-on-surface flex items-center justify-center"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
          <img
            id="lightbox-img"
            src={photos[lightboxIdx]?.src ?? photos[0].src}
            alt="Expanded vehicle photo"
            className="max-h-[85vh] max-w-full rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
