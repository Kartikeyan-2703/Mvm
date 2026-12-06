import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthModal } from './AuthModal';

export type ActiveNavSection = 'home' | 'browse' | 'details' | 'list' | 'events';

interface NavbarProps {
  activeSection: ActiveNavSection;
}

export function Navbar({ activeSection }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authModal, setAuthModal] = useState<{ open: boolean; mode: 'signin' | 'signup' }>({
    open: false,
    mode: 'signin',
  });

  const exploreLinkClass =
    activeSection === 'browse'
      ? 'text-label-lg text-primary font-semibold border-b-2 border-primary py-1'
      : activeSection === 'home' || activeSection === 'details'
        ? 'text-label-lg text-on-surface hover:text-primary transition-colors duration-state-change'
        : 'text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change';

  const eventsLinkClass =
    activeSection === 'events'
      ? 'text-label-lg text-primary font-semibold border-b-2 border-primary py-1'
      : 'text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change';

  const listBtnClass =
    activeSection === 'list'
      ? 'inline-flex items-center justify-center px-4 py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg ring-2 ring-primary/30'
      : 'inline-flex items-center justify-center px-4 py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg transition-opacity duration-state-change hover:opacity-90';

  return (
    <>
      <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex flex-col shrink-0">
            <span className="font-headline text-headline-md text-primary tracking-tight" data-design-text-token="headline-md">
              MOVEON
            </span>
            <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
              Rent. Launch. Grow.
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6" aria-label="Primary">
            <Link to="/browse" className={exploreLinkClass}>
              <span data-design-text-token="label-lg">Explore Rentals</span>
            </Link>
            <Link
              to="/browse?type=Food%20Truck"
              className="text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change"
            >
              <span data-design-text-token="label-lg">Food Trucks</span>
            </Link>
            <Link
              to="/browse?type=Food%20Cart"
              className="text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change"
            >
              <span data-design-text-token="label-lg">Food Carts</span>
            </Link>
            <Link
              to="/browse?type=Food%20Trailer"
              className="text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change"
            >
              <span data-design-text-token="label-lg">Food Trailers</span>
            </Link>
            <Link to="/events" className={eventsLinkClass}>
              <span data-design-text-token="label-lg">Rent for Events</span>
            </Link>
            <Link
              to="/#how-it-works"
              className="text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change"
            >
              <span data-design-text-token="label-lg">How It Works</span>
            </Link>
          </nav>

          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <Link to="/list-vehicle" className={listBtnClass}>
              <span data-design-text-token="label-lg">List Your Vehicle</span>
            </Link>
            <button
              type="button"
              onClick={() => setAuthModal({ open: true, mode: 'signin' })}
              className="px-3 py-2 text-label-lg text-on-surface hover:text-primary transition-colors duration-state-change"
            >
              <span data-design-text-token="label-lg">Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => setAuthModal({ open: true, mode: 'signup' })}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-primary-hover"
            >
              <span data-design-text-token="label-lg">Get Started</span>
            </button>
          </div>

          <button
            type="button"
            id="mobile-menu-btn"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline-variant text-on-surface hover:bg-surface-low"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              menu
            </span>
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div id="mobile-menu" className="lg:hidden border-t border-outline-variant bg-surface px-4 py-5">
            <nav className="flex flex-col gap-3" aria-label="Mobile Navigation">
              <Link
                to="/browse"
                onClick={() => setMobileOpen(false)}
                className={`py-2 text-title-md ${activeSection === 'browse' ? 'text-primary' : 'text-on-surface'}`}
              >
                <span data-design-text-token="title-md">Explore Rentals</span>
              </Link>
              <Link
                to="/browse?type=Food%20Truck"
                onClick={() => setMobileOpen(false)}
                className="py-2 text-title-md text-on-surface-variant"
              >
                <span data-design-text-token="title-md">Food Trucks</span>
              </Link>
              <Link
                to="/browse?type=Food%20Cart"
                onClick={() => setMobileOpen(false)}
                className="py-2 text-title-md text-on-surface-variant"
              >
                <span data-design-text-token="title-md">Food Carts</span>
              </Link>
              <Link
                to="/browse?type=Food%20Trailer"
                onClick={() => setMobileOpen(false)}
                className="py-2 text-title-md text-on-surface-variant"
              >
                <span data-design-text-token="title-md">Food Trailers</span>
              </Link>
              <Link
                to="/events"
                onClick={() => setMobileOpen(false)}
                className={`py-2 text-title-md ${activeSection === 'events' ? 'text-primary' : 'text-on-surface-variant'}`}
              >
                <span data-design-text-token="title-md">Rent for Events</span>
              </Link>
              <Link
                to="/#how-it-works"
                onClick={() => setMobileOpen(false)}
                className="py-2 text-title-md text-on-surface-variant"
              >
                <span data-design-text-token="title-md">How It Works</span>
              </Link>
              <div className="pt-3 border-t border-outline-variant flex flex-col gap-2.5">
                <Link
                  to="/list-vehicle"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-5 py-3 rounded-full bg-accent text-on-accent text-label-lg"
                >
                  <span data-design-text-token="label-lg">List Your Vehicle</span>
                </Link>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      setAuthModal({ open: true, mode: 'signin' });
                    }}
                    className="px-4 py-2.5 rounded-full border border-outline-variant text-on-surface text-label-lg"
                  >
                    <span data-design-text-token="label-lg">Sign In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      setAuthModal({ open: true, mode: 'signup' });
                    }}
                    className="px-4 py-2.5 rounded-full bg-primary text-on-primary text-label-lg"
                  >
                    <span data-design-text-token="label-lg">Get Started</span>
                  </button>
                </div>
              </div>
            </nav>
          </div>
        )}
      </header>

      <AuthModal
        isOpen={authModal.open}
        mode={authModal.mode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}
