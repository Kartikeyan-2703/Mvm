import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLocationContext } from '../context/locationContextStore';

export type ActiveNavSection =
  | 'home'
  | 'browse'
  | 'details'
  | 'list'
  | 'events'
  | 'about'
  | 'contact';

export interface NavbarProps {
  activeSection: ActiveNavSection;
  variant?: 'hero' | 'solid';
}

export function Navbar({ activeSection, variant = 'solid' }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { selectedCity, openLocationModal } = useLocationContext();

  const isExploreActive = activeSection === 'browse' || activeSection === 'details';
  const isAboutActive = activeSection === 'about';
  const isContactActive = activeSection === 'contact';
  const isListActive = activeSection === 'list';

  const headerClass =
    variant === 'hero'
      ? 'relative z-40 bg-transparent'
      : 'sticky top-0 z-40 bg-[#064B38] border-b border-white/10';

  const centerNavLinkClass = (active: boolean) =>
    `group relative inline-flex items-center gap-1.5 py-1.5 text-[12.5px] transition-colors duration-state-change whitespace-nowrap ${
      active ? 'text-white font-semibold' : 'text-white/85 font-medium hover:text-white'
    }`;

  const listBtnClass = isListActive
    ? 'inline-flex items-center justify-center px-3 py-1.5 rounded-full border border-white bg-white/15 text-white text-[12px] font-medium transition-colors duration-state-change whitespace-nowrap'
    : 'inline-flex items-center justify-center px-3 py-1.5 rounded-full border border-white/45 text-white hover:bg-white/10 text-[12px] font-medium transition-colors duration-state-change whitespace-nowrap';

  return (
    <header className={headerClass}>
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-3">
        {/* Left Section — Brand Logo + Selected Location Pill */}
        <div className="flex items-center gap-3 shrink-0 min-w-0">
          <Link to="/" className="inline-flex items-center shrink-0">
            <img
              src="/images/moveon_logo_dark.png"
              alt="Moveon Motors"
              className="h-12 sm:h-14 w-auto object-contain"
            />
          </Link>

          <button
            type="button"
            onClick={openLocationModal}
            aria-label={`Change selected city (currently ${selectedCity})`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-white text-[12px] hover:bg-white/15 transition-colors duration-state-change max-w-[130px] sm:max-w-[155px]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5 text-white/90 shrink-0"
              aria-hidden="true"
            >
              <path d="M12 21s-6-5.686-6-10a6 6 0 1 1 12 0c0 4.314-6 10-6 10Z" />
              <circle cx="12" cy="11" r="2.25" />
            </svg>
            <span className="text-[12px] font-medium text-white truncate" data-design-text-token="label-lg">
              {selectedCity}
            </span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5 text-white/80 shrink-0"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>

        {/* Center Section — 3 Primary Links with Monochrome Outline SVG Icons */}
        <nav className="hidden lg:flex items-center justify-center gap-5 xl:gap-7" aria-label="Primary">
          <Link to="/browse" className={centerNavLinkClass(isExploreActive)}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4 shrink-0"
              aria-hidden="true"
            >
              <path d="M10 17h4V5H2v12h3" />
              <path d="M14 9h4l4 4v4h-3" />
              <circle cx="7.5" cy="17.5" r="2.5" />
              <circle cx="16.5" cy="17.5" r="2.5" />
            </svg>
            <span data-design-text-token="label-lg">Explore Rentals</span>
            <span
              className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#B8F58A] transition-all duration-150 ${
                isExploreActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-50 group-hover:opacity-50 group-hover:scale-x-100'
              }`}
              aria-hidden="true"
            />
          </Link>

          <Link to="/about" className={centerNavLinkClass(isAboutActive)}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4 shrink-0"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
            <span data-design-text-token="label-lg">About Us</span>
            <span
              className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#B8F58A] transition-all duration-150 ${
                isAboutActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-50 group-hover:opacity-50 group-hover:scale-x-100'
              }`}
              aria-hidden="true"
            />
          </Link>

          <Link to="/contact" className={centerNavLinkClass(isContactActive)}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4 shrink-0"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            <span data-design-text-token="label-lg">Contact Us</span>
            <span
              className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#B8F58A] transition-all duration-150 ${
                isContactActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-50 group-hover:opacity-50 group-hover:scale-x-100'
              }`}
              aria-hidden="true"
            />
          </Link>
        </nav>

        {/* Right Section — Search Icon + User Actions */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <Link
            to="/browse"
            aria-label="Search vehicles"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-white/85 hover:text-white hover:bg-white/10 transition-colors duration-state-change"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </Link>

          <Link to="/list-vehicle" className={listBtnClass}>
            <span data-design-text-token="label-lg">List Your Vehicle</span>
          </Link>

          <Link
            to="/login"
            className="px-2 py-1.5 text-[12.5px] font-medium text-white/90 hover:text-white transition-colors duration-state-change whitespace-nowrap"
          >
            <span data-design-text-token="label-lg">Sign In</span>
          </Link>

          <Link
            to="/register"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#B8F58A] text-[#064B38] hover:bg-[#a8ec76] font-semibold text-[12px] transition-colors duration-state-change whitespace-nowrap"
          >
            <span data-design-text-token="label-lg">Get Started</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5 shrink-0"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </Link>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          id="mobile-menu-btn"
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border border-white/25 text-white hover:bg-white/10 transition-colors shrink-0"
        >
          {mobileOpen ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5"
              aria-hidden="true"
            >
              <path d="M4 7h16" />
              <path d="M4 12h16" />
              <path d="M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div id="mobile-menu" className="lg:hidden border-t border-white/10 bg-[#064B38] px-4 py-4">
          <nav className="flex flex-col gap-2.5 max-w-[1120px] mx-auto" aria-label="Mobile Navigation">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openLocationModal();
              }}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-left hover:bg-white/15 transition-colors"
            >
              <span className="flex items-center gap-2 text-[12.5px] font-medium text-white min-w-0">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4 text-[#B8F58A] shrink-0"
                  aria-hidden="true"
                >
                  <path d="M12 21s-6-5.686-6-10a6 6 0 1 1 12 0c0 4.314-6 10-6 10Z" />
                  <circle cx="12" cy="11" r="2.25" />
                </svg>
                <span className="truncate">City: {selectedCity}</span>
              </span>
              <span className="text-[12px] font-semibold text-[#B8F58A] shrink-0">Change</span>
            </button>

            <Link
              to="/browse"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 px-2 py-2 rounded-lg text-[13.5px] ${
                isExploreActive ? 'text-[#B8F58A] font-semibold bg-white/5' : 'text-white/90 hover:text-white'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 shrink-0"
                aria-hidden="true"
              >
                <path d="M10 17h4V5H2v12h3" />
                <path d="M14 9h4l4 4v4h-3" />
                <circle cx="7.5" cy="17.5" r="2.5" />
                <circle cx="16.5" cy="17.5" r="2.5" />
              </svg>
              <span data-design-text-token="title-md">Explore Rentals</span>
            </Link>

            <Link
              to="/about"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 px-2 py-2 rounded-lg text-[13.5px] ${
                isAboutActive ? 'text-[#B8F58A] font-semibold bg-white/5' : 'text-white/90 hover:text-white'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 shrink-0"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 16v-4" />
                <path d="M12 8h.01" />
              </svg>
              <span data-design-text-token="title-md">About Us</span>
            </Link>

            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 px-2 py-2 rounded-lg text-[13.5px] ${
                isContactActive ? 'text-[#B8F58A] font-semibold bg-white/5' : 'text-white/90 hover:text-white'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 shrink-0"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
              <span data-design-text-token="title-md">Contact Us</span>
            </Link>

            <Link
              to="/browse"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 px-2 py-2 rounded-lg text-[13.5px] text-white/90 hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 shrink-0"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <span>Search Vehicles</span>
            </Link>

            <div className="pt-3 mt-1 border-t border-white/10 flex flex-col gap-2.5">
              <Link
                to="/list-vehicle"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center px-4 py-2 rounded-full border border-white/45 text-white hover:bg-white/10 text-[12.5px] font-medium transition-colors"
              >
                <span data-design-text-token="label-lg">List Your Vehicle</span>
              </Link>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-4 py-2 rounded-full border border-white/25 text-white/90 hover:text-white text-[12.5px] font-medium transition-colors"
                >
                  <span data-design-text-token="label-lg">Sign In</span>
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#B8F58A] text-[#064B38] hover:bg-[#a8ec76] text-[12.5px] font-semibold transition-colors"
                >
                  <span data-design-text-token="label-lg">Get Started</span>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </Link>
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
