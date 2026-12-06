import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { BrowseRentalsPage } from './pages/BrowseRentalsPage';
import { VehicleDetailsPage } from './pages/VehicleDetailsPage';
import { ListVehiclePage } from './pages/ListVehiclePage';
import { RentForEventsPage } from './pages/RentForEventsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const ROUTE_TITLES: Array<{ match: (path: string) => boolean; title: string }> = [
  { match: (p) => p === '/', title: 'Moveon — Food Truck Rentals Marketplace | Rent. Launch. Grow.' },
  { match: (p) => p.startsWith('/browse'), title: 'Browse All Rentals — Moveon Food Truck Marketplace' },
  { match: (p) => p.startsWith('/vehicles'), title: 'Vehicle Details | Moveon' },
  { match: (p) => p.startsWith('/list-vehicle'), title: 'List Your Vehicle — Moveon Food Truck Marketplace' },
  { match: (p) => p.startsWith('/events'), title: 'Rent for Events — Moveon Food Truck Marketplace' },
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
      <ScrollAndTitleManager />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/browse" element={<BrowseRentalsPage />} />
        <Route path="/vehicles/:id" element={<VehicleDetailsPage />} />
        <Route path="/list-vehicle" element={<ListVehiclePage />} />
        <Route path="/events" element={<RentForEventsPage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
