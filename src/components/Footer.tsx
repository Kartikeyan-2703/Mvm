import { Link } from 'react-router-dom';

interface FooterProps {
  variant?: 'full' | 'compact';
}

export function Footer({ variant = 'full' }: FooterProps) {
  if (variant === 'compact') {
    return (
      <footer className="bg-surface border-t border-outline-variant py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-headline text-title-lg text-primary" data-design-text-token="title-lg">
              MOVEON
            </span>
            <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
              Rent. Launch. Grow. · Chennai &amp; Tamil Nadu
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-body-md text-on-surface-variant">
            <Link to="/" className="hover:text-primary">
              <span data-design-text-token="body-md">Home</span>
            </Link>
            <Link to="/list-vehicle" className="hover:text-primary">
              <span data-design-text-token="body-md">List Your Vehicle</span>
            </Link>
            <Link to="/events" className="hover:text-primary">
              <span data-design-text-token="body-md">Events</span>
            </Link>
            <a href="https://wa.me/919840012345" className="text-primary font-medium hover:underline">
              <span data-design-text-token="body-md">WhatsApp Support</span>
            </a>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-surface border-t border-outline-variant py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-outline-variant">
          <div className="md:col-span-4 flex flex-col gap-3">
            <span className="font-headline text-headline-md text-primary" data-design-text-token="headline-md">
              MOVEON
            </span>
            <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
              Rent. Launch. Grow.
            </p>
            <p className="text-body-md text-on-surface-variant max-w-xs" data-design-text-token="body-md">
              Food truck, cart, and trailer rental marketplace serving Chennai and Tamil Nadu.
            </p>
            <a
              href="https://wa.me/919840012345"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 self-start px-4 py-2 rounded-full bg-primary-container text-on-primary-container text-label-lg mt-1"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chat
              </span>
              <span data-design-text-token="label-lg">WhatsApp Us</span>
            </a>
          </div>

          <div className="md:col-span-2 flex flex-col gap-2.5">
            <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
              Marketplace
            </h3>
            <Link to="/browse" className="text-body-md text-on-surface-variant hover:text-primary">
              <span data-design-text-token="body-md">Explore Rentals</span>
            </Link>
            <Link to="/list-vehicle" className="text-body-md text-on-surface-variant hover:text-primary">
              <span data-design-text-token="body-md">List Your Vehicle</span>
            </Link>
            <Link to="/#how-it-works" className="text-body-md text-on-surface-variant hover:text-primary">
              <span data-design-text-token="body-md">How It Works</span>
            </Link>
          </div>

          <div className="md:col-span-3 flex flex-col gap-2.5">
            <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
              Company
            </h3>
            <a href="#about" className="text-body-md text-on-surface-variant hover:text-primary">
              <span data-design-text-token="body-md">About Us</span>
            </a>
            <a href="#contact" className="text-body-md text-on-surface-variant hover:text-primary">
              <span data-design-text-token="body-md">Contact</span>
            </a>
            <a href="#faq" className="text-body-md text-on-surface-variant hover:text-primary">
              <span data-design-text-token="body-md">FAQ</span>
            </a>
          </div>

          <div className="md:col-span-3 flex flex-col gap-2.5">
            <h3 className="font-title text-title-md text-on-surface" data-design-text-token="title-md">
              Legal &amp; Ops
            </h3>
            <a href="#terms" className="text-body-md text-on-surface-variant hover:text-primary">
              <span data-design-text-token="body-md">Terms &amp; Conditions</span>
            </a>
            <a href="#privacy" className="text-body-md text-on-surface-variant hover:text-primary">
              <span data-design-text-token="body-md">Privacy Policy</span>
            </a>
            <Link to="/admin" className="text-body-md text-primary font-medium hover:underline">
              <span data-design-text-token="body-md">Admin Portal</span>
            </Link>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
            © 2026 Moveon Rentals Marketplace. Chennai, India.
          </p>
          <div className="flex items-center gap-4 text-on-surface-variant">
            <a href="#instagram" aria-label="Moveon on Instagram" className="hover:text-primary transition-colors">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5a4.25 4.25 0 0 0 4.25 4.25h8.5a4.25 4.25 0 0 0 4.25-4.25v-8.5a4.25 4.25 0 0 0-4.25-4.25h-8.5Zm9.5 2.25a1 1 0 1 1 0 2 1 1 0 0 1 0-2ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
              </svg>
            </a>
            <a href="#linkedin" aria-label="Moveon on LinkedIn" className="hover:text-primary transition-colors">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
              </svg>
            </a>
            <a href="#x" aria-label="Moveon on X" className="hover:text-primary transition-colors">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
