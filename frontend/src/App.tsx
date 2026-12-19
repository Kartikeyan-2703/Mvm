import { PoliciesPage } from './pages/PoliciesPage';
import { CorrectionPage } from './pages/CorrectionPage';
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LocationProvider } from './context/LocationContext';
import { LocationModal } from './components/LocationModal';
import { FoodTruckLoader } from './components/FoodTruckLoader';
import { HomePage } from './pages/HomePage';
import { BrowseRentalsPage } from './pages/BrowseRentalsPage';
import { VehicleDetailsPage } from './pages/VehicleDetailsPage';
import { ListVehiclePage } from './pages/ListVehiclePage';
import { RentForEventsPage } from './pages/RentForEventsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';

const ROUTE_TITLES: Array<{ match: (path: string) => boolean; title: string }> = [
  { match: (p) => p === '/', title: 'Moveon — Food Truck Rentals Marketplace | Rent. Launch. Grow.' },
  { match: (p) => p.startsWith('/login'), title: 'Partner & Customer Login — Moveon Motors' },
  { match: (p) => p.startsWith('/register'), title: 'Create Account — Moveon Motors' },
  { match: (p) => p.startsWith('/forgot-password'), title: 'Reset Password — Moveon Motors' },
  { match: (p) => p.startsWith('/browse'), title: 'Browse All Rentals — Moveon Food Truck Marketplace' },
  { match: (p) => p.startsWith('/vehicles'), title: 'Vehicle Details | Moveon' },
  { match: (p) => p.startsWith('/list-vehicle'), title: 'List Your Vehicle — Moveon Food Truck Marketplace' },
  { match: (p) => p.startsWith('/events'), title: 'Rent for Events — Moveon Food Truck Marketplace' },
  { match: (p) => p.startsWith('/about'), title: 'About Moveon Motors — Rentals & Custom Builds' },
  { match: (p) => p.startsWith('/policies'), title: 'Listing and enquiry policies | Moveon Motors' },
  { match: (p) => p.startsWith('/contact'), title: 'Contact Moveon Motors' },
  { match: (p) => p.startsWith('/admin'), title: 'Moveon Admin Dashboard — Marketplace Operations' },
];

function ScrollAndTitleManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const matched = ROUTE_TITLES.find((r) => r.match(pathname));
    if (matched) document.title = matched.title;

    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <LocationProvider>
        <ScrollAndTitleManager />
        <LocationModal />
        <FoodTruckLoader />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<LoginPage defaultMode="register" />} />
          <Route path="/forgot-password" element={<LoginPage defaultMode="forgot" />} />
          <Route path="/browse" element={<BrowseRentalsPage />} />
          <Route path="/vehicles/:id" element={<VehicleDetailsPage />} />
          <Route
            path="/list-vehicle/edit/:id"
            element={import.meta.env.DEV ? <CorrectionPage /> : (
              <main className="p-6" role="alert">Online listing corrections are unavailable. Please contact Moveon.</main>
            )}
          />
          <Route path="/list-vehicle" element={<ListVehiclePage />} />
          <Route path="/events" element={<RentForEventsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/policies" element={<PoliciesPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/admin" element={import.meta.env.DEV ? <AdminDashboardPage /> : <Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </LocationProvider>
    </BrowserRouter>
  );
}

export default App;
