import { Link } from 'react-router-dom';
import { SectionCurve } from './SectionCurve';

const actions = [
  { to: '/browse', label: 'Explore Rentals', style: 'bg-[#B8F58A] text-[#063c2d] border-transparent hover:bg-[#ccffa5]' },
  { to: '/about', label: 'Build with Moveon', style: 'border-white/70 bg-white/5 text-white hover:bg-white/15' },
];

const features = [
  { icon: 'verified_user', title: 'Verified Vehicles', description: 'Quality checked and business ready.' },
  { icon: 'layers', title: 'Custom Solutions', description: 'Get a vehicle built for your brand.' },
  { icon: 'handshake', title: 'End-to-End Support', description: 'From selection to on-road operations.' },
];

export function AboutMoveon() {
  return (
    <section id="about-moveon" aria-labelledby="about-moveon-title" className="pb-6">
      <div className="bg-primary text-white">
        <SectionCurve />
        <div className="mx-auto grid max-w-[1120px] items-center gap-6 px-4 py-7 sm:px-6 md:grid-cols-2 lg:gap-10 lg:px-8 lg:py-10">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#B8F58A] lg:text-sm">
              <span className="h-0.5 w-7 rounded-full bg-current" />
              About Moveon Motors
            </p>
            <h2 id="about-moveon-title" className="mt-3 font-headline text-[clamp(1.6rem,7vw,2.5rem)] font-bold leading-[1.1] tracking-tight md:text-[clamp(1.875rem,3.4vw,2.5rem)]">
              Your Food Business. <span className="block text-[#B8F58A]">Our Mobility.</span>
            </h2>
            <p className="mt-4 text-balance text-base font-bold leading-snug lg:text-[19px]">
              From your first idea to your next big location.
            </p>
            <p className="mt-2 max-w-[490px] text-sm leading-relaxed text-white/90 lg:text-[15px]">
              Moveon Motors makes it easier to start, grow and expand your food business with mobile food vehicles and custom-built solutions.
            </p>
            <div className="mt-6 flex flex-col gap-3 md:flex-row">
              {actions.map(({ to, label, style }) => (
                <Link
                  key={to}
                  to={to}
                  className={`group inline-flex min-h-12 items-center justify-center gap-3 rounded-full border px-3 py-3 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:gap-5 lg:px-6 lg:text-[15px] ${style}`}
                >
                  {label}
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-[18px] shrink-0 transition-transform motion-safe:group-hover:translate-x-1">
                    <path d="M3 10h14m-6-6 6 6-6 6" />
                  </svg>
                </Link>
              ))}
            </div>
          </div>
          <img
            src="/images/homepage-hero/c311cf34-b9ad-45a9-89ce-7f07c7ff95eb.webp"
            alt="Mannan food truck with an illuminated serving window at night"
            loading="lazy"
            className="aspect-[1.48] w-full rounded-2xl object-cover object-[82%_center]"
          />
        </div>
        <SectionCurve inverted />
      </div>
      <ul className="mx-auto grid max-w-[1120px] gap-4 px-4 py-6 sm:px-6 md:grid-cols-3 md:gap-0 md:divide-x md:divide-outline-variant lg:px-8">
        {features.map(({ icon, title, description }) => (
          <li key={title} className="flex items-center gap-3 md:px-4 md:first:pl-0 md:last:pr-0 lg:gap-4 lg:px-6">
            <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e9f5ed] text-primary">
              <span className="material-symbols-outlined">{icon}</span>
            </span>
            <div>
              <h3 className="font-headline text-sm font-semibold text-on-surface lg:text-base">{title}</h3>
              <p className="mt-1 text-[13px] leading-snug text-on-surface-variant">{description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
