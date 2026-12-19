import { Link } from 'react-router-dom';
import { useLocationContext } from '../context/locationContextStore';
import { HeroNavIcon } from './HeroNavIcon';
import type { ActiveNavSection } from './Navbar';

const destinations = [
  { icon: 'rentals', label: 'Explore Rentals', to: '/browse', section: 'browse' },
  { icon: 'builds', label: 'Custom Builds', to: '/about', section: 'builds' },
  { icon: 'team', label: 'About Us', to: '/about', section: 'about' },
  { icon: 'contact', label: 'Contact Us', to: '/contact', section: 'contact' },
] as const;

export function MobileNavigation({ activeSection }: { activeSection: ActiveNavSection }) {
  const { selectedCity, openLocationModal } = useLocationContext();
  const current = activeSection === 'details' ? 'browse' : activeSection;
  const searchLabel = activeSection === 'home' ? 'Search vehicles' : 'Search Vehicles';

  return (
    <nav className="mobile-nav lg:hidden" aria-label="Primary">
      <div className="mobile-nav-brand">
        <Link to="/"><img src="/images/moveon_logo_dark.png" alt="Moveon Motors" /></Link>
        <button type="button" onClick={openLocationModal} aria-label={`Change selected city (currently ${selectedCity})`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" />
          </svg>
          <span className="truncate">{selectedCity}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </button>
        <Link to="/browse" aria-label={searchLabel} title={searchLabel} className="ml-auto size-10">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" /></svg>
        </Link>
        <Link to="/login" className="h-10 px-1 text-lime-accent">Sign In</Link>
      </div>
      <div className="mobile-nav-links">
        {destinations.map(({ icon, label, to, section }) => (
          <Link key={icon} to={to} aria-current={current === section ? 'page' : undefined}>
            <HeroNavIcon name={icon} />
            {label}
          </Link>
        ))}
      </div>
      <div className="mobile-nav-actions">
        <Link to="/register" className="bg-lime-accent text-primary-deep">
          Get Started
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg>
        </Link>
        <Link to="/list-vehicle" className="border border-white/60">List Your Vehicle</Link>
      </div>
    </nav>
  );
}
