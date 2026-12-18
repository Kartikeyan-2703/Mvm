import { Link } from 'react-router-dom';

interface FooterProps {
  variant?: 'full' | 'compact';
}

interface FooterLinkItem {
  label: string;
  to?: string;
}

interface FooterColumn {
  title: string;
  items: FooterLinkItem[];
}

const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    title: 'MOVEON',
    items: [
      { label: 'About Us', to: '/about' },
      { label: 'Our Story', to: '/about' },
      { label: 'Team' },
      { label: 'Careers' },
    ],
  },
  {
    title: 'RENTALS',
    items: [
      { label: 'Food Truck Rentals', to: '/browse?type=Food%20Truck' },
      { label: 'Food Cart Rentals', to: '/browse?type=Food%20Cart' },
      { label: 'Food Trailer Rentals', to: '/browse?type=Food%20Trailer' },
      { label: 'Rent for Events', to: '/events' },
    ],
  },
  {
    title: 'BUILDS',
    items: [
      { label: 'Custom Food Trucks', to: '/about' },
      { label: 'Food Cart Fabrication', to: '/about' },
      { label: 'Food Trailer Construction', to: '/about' },
      { label: 'Kitchen & Equipment Setup', to: '/contact' },
    ],
  },
  {
    title: 'SUPPORT',
    items: [
      { label: 'Help Center', to: '/contact' },
      { label: 'FAQs', to: '/#how-it-works' },
      { label: 'Safety & Guidelines' },
      { label: 'Contact Us', to: '/contact' },
    ],
  },
  {
    title: 'LEGAL',
    items: [
      { label: 'Privacy Policy', to: '/policies#privacy' },
      { label: 'Terms of Service', to: '/policies#terms' },
      { label: 'Refund & Cancellation' },
    ],
  },
];

export function Footer({ variant: _variant = 'full' }: FooterProps) {
  return (
    <footer className="relative bg-transparent text-[#DCE8E2] overflow-hidden">
      {/* Illustrated Landscape Scene — seamless alpha blend at top edge into any page background */}
      <div className="relative w-full overflow-hidden">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#022A21] to-transparent"
          aria-hidden="true"
        />
        <img
          src="/images/footer_landscape.jpg"
          alt="Illustrated mountain sunset landscape with a Moveon food truck, outdoor dining setup, and full tree canopy"
          style={{
            maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.55) 6%, black 14%, black 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.55) 6%, black 14%, black 100%)',
          }}
          className="relative z-10 w-full h-56 sm:h-72 md:h-auto md:max-h-[480px] object-cover object-[90%_bottom] md:object-bottom block select-none"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-6 bg-gradient-to-b from-transparent to-[#022A21]"
          aria-hidden="true"
        />
      </div>

      {/* 5-Column Navigation + Bottom Branding Bar */}
      <div className="bg-[#022A21]">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-7 pb-6 sm:pb-7">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-y-8 gap-x-6 lg:gap-0 pb-8 sm:pb-10">
          {FOOTER_COLUMNS.map((column, idx) => (
            <nav
              key={column.title}
              aria-label={column.title}
              className={`flex flex-col gap-3 ${
                idx === 0
                  ? 'lg:pr-4 xl:pr-5'
                  : 'lg:border-l lg:border-[#124133] lg:px-4 xl:px-5'
              }`}
            >
              <h3
                className="font-headline text-label-lg uppercase tracking-wider text-surface"
                data-design-text-token="label-lg"
              >
                {column.title}
              </h3>
              <ul className="flex flex-col gap-2">
                {column.items.map((item) => (
                  <li key={item.label}>
                    {item.to ? (
                      <Link
                        to={item.to}
                        className="text-body-md text-[#C9DAD2] hover:text-surface transition-colors duration-state-change"
                      >
                        <span data-design-text-token="body-md">{item.label}</span>
                      </Link>
                    ) : (
                      <span
                        aria-disabled="true"
                        title={`${item.label} — Coming soon`}
                        className="text-body-md text-[#C9DAD2]/80 cursor-default select-none"
                      >
                        <span data-design-text-token="body-md">{item.label}</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Bottom Branding & Social Icons Row */}
        <div className="pt-6 border-t border-[#124133] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-6">
            <Link to="/" aria-label="Moveon Motors home" className="inline-flex items-center shrink-0 self-start sm:self-auto">
              <img
                src="/images/moveon_logo_dark.png"
                alt="Moveon Motors"
                className="h-11 sm:h-12 w-auto object-contain"
              />
            </Link>
            <span className="hidden sm:block h-7 w-px bg-[#1B5242]" aria-hidden="true" />
            <p className="font-body text-body-md text-[#DCE8E2]" data-design-text-token="body-md">
              Your Partner for Food Truck Rentals &amp; Custom Builds.
            </p>
          </div>

          {/* Placeholder Social Badges (rendered without fake links until official URLs are configured) */}
          <div className="flex items-center gap-3 shrink-0" aria-label="Social media channels">
            <span
              role="img"
              aria-label="Instagram (coming soon)"
              title="Instagram — URL not configured yet"
              className="w-9 h-9 rounded-md border border-[#DCE8E2]/35 bg-[#03332A]/60 text-[#DCE8E2] flex items-center justify-center"
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
              </svg>
            </span>

            <span
              role="img"
              aria-label="YouTube (coming soon)"
              title="YouTube — URL not configured yet"
              className="w-9 h-9 rounded-md border border-[#DCE8E2]/35 bg-[#03332A]/60 text-[#DCE8E2] flex items-center justify-center"
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="2.5" y="5" width="19" height="14" rx="4" />
                <path d="M10 9.2L15.5 12L10 14.8V9.2Z" fill="currentColor" stroke="none" />
              </svg>
            </span>

            <span
              role="img"
              aria-label="LinkedIn (coming soon)"
              title="LinkedIn — URL not configured yet"
              className="w-9 h-9 rounded-md border border-[#DCE8E2]/35 bg-[#03332A]/60 text-[#DCE8E2] flex items-center justify-center"
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="3.5" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M8.2 10.5V16.2M8.2 7.8V8.1M11.6 16.2V10.5M11.6 12.6C11.6 11.2 12.6 10.4 13.8 10.4C15.1 10.4 15.8 11.2 15.8 12.8V16.2"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </div>
        </div>

        {/* Powered by Signature */}
        <div className="pt-2 text-center">
          <a
            href="https://neuralweblabs.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Powered by NeuralWeb Labs (opens in a new tab)"
            className="inline-block font-body text-[13px] leading-5 tracking-[0.01em] font-medium neuralweb-labs-brand rounded-sm hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FCE6]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#022A21] transition-opacity duration-state-change"
          >
            Powered by{' '}
            <span className="font-headline font-semibold tracking-[0.02em]">
              NeuralWeb Labs
            </span>
          </a>
        </div>
        </div>
      </div>
    </footer>
  );
}
