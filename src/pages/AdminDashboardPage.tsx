import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {AdminGate,AdminRequests} from '../components/AdminRequests';
import { INITIAL_ADMIN_VEHICLES, MONTHLY_VOLUME, type AdminVehicleRow } from '../data/marketplaceData';

type AdminTabId = 'overview' | 'vehicles' | 'owners' | 'enquiries' | 'bookings' | 'commission';

const TAB_TITLES: Record<AdminTabId, string> = {
  overview: 'Marketplace Overview',
  vehicles: 'Vehicle Listings',
  owners: 'Owner Applications',
  enquiries: 'Customer Enquiries',
  bookings: 'Booking Management',
  commission: 'Commission & Owner Payouts',
};

interface NavButtonDef {
  id: string;
  tab: AdminTabId;
  icon: string;
  label: string;
  size: 'lg' | 'sm';
}

const PRIMARY_NAV: NavButtonDef[] = [
  { id: 'overview', tab: 'overview', icon: 'dashboard', label: 'Overview', size: 'lg' },
  { id: 'vehicles', tab: 'vehicles', icon: 'local_shipping', label: 'Vehicle Listings', size: 'lg' },
  { id: 'owners', tab: 'owners', icon: 'badge', label: 'Owner Applications', size: 'lg' },
  { id: 'enquiries', tab: 'enquiries', icon: 'forum', label: 'Customer Enquiries', size: 'lg' },
  { id: 'bookings', tab: 'bookings', icon: 'event_note', label: 'Bookings', size: 'lg' },
  { id: 'commission', tab: 'commission', icon: 'payments', label: 'Commission & Revenue', size: 'lg' },
  { id: 'payouts', tab: 'commission', icon: 'account_balance_wallet', label: 'Owner Payouts', size: 'lg' },
];

const SECONDARY_NAV: NavButtonDef[] = [
  { id: 'categories', tab: 'overview', icon: 'category', label: 'Categories', size: 'sm' },
  { id: 'cities', tab: 'overview', icon: 'location_city', label: 'Cities', size: 'sm' },
  { id: 'featured', tab: 'vehicles', icon: 'star', label: 'Featured Listings', size: 'sm' },
  { id: 'content', tab: 'overview', icon: 'article', label: 'Website Content', size: 'sm' },
  { id: 'settings', tab: 'commission', icon: 'settings', label: 'Settings', size: 'sm' },
];

export function AdminDashboardPage() {
  return <AdminGate>{(name,logout)=><Dashboard name={name} logout={logout}/>}</AdminGate>;
}
function Dashboard({name,logout}:{name:string;logout:()=>void}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTabId>('vehicles');
  const [activeBtnId, setActiveBtnId] = useState('vehicles');
  const [vehicles, setVehicles] = useState<AdminVehicleRow[]>(INITIAL_ADMIN_VEHICLES);
  const [vehSearch, setVehSearch] = useState('');
  const [vehStatus, setVehStatus] = useState('All');
  const [calcRental, setCalcRental] = useState(50000);
  const [calcPct, setCalcPct] = useState(15);

  const filteredVehicles = useMemo(() => {
    const q = vehSearch.toLowerCase();
    return vehicles.filter((v) => {
      if (vehStatus !== 'All' && v.status !== vehStatus) return false;
      if (q && !v.name.toLowerCase().includes(q) && !v.city.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [vehicles, vehSearch, vehStatus]);

  const calcEarnings = Math.round((calcRental || 0) * ((calcPct || 0) / 100));
  const calcPayable = Math.max(0, (calcRental || 0) - calcEarnings);

  function handleNavClick(item: NavButtonDef) {
    setActiveTab(item.tab);
    setActiveBtnId(item.id);
    setSidebarOpen(false);
  }

  function approveVehicle(id: number) {
    setVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, status: 'Approved' } : v)));
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface-low text-on-surface font-body antialiased">
      {/* Internal Admin Sidebar */}
      <aside
        id="admin-sidebar"
        className={`${
          sidebarOpen ? 'flex fixed inset-y-0 left-0 z-50 w-64' : 'hidden'
        } lg:flex lg:w-64 lg:shrink-0 bg-primary text-on-primary flex-col justify-between min-h-screen p-5`}
      >
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-headline text-headline-md tracking-tight" data-design-text-token="headline-md">
                MOVEON
              </span>
              <p className="text-label-sm text-primary-container" data-design-text-token="label-sm">
                Admin Operations
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-on-primary"
              aria-label="Close sidebar"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <nav className="flex flex-col gap-1" aria-label="Admin Navigation">
            {PRIMARY_NAV.map((item) => {
              const isActive = activeBtnId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={`admin-nav-btn flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left text-label-lg ${
                    isActive ? 'bg-primary-hover text-on-primary' : 'text-primary-container hover:bg-primary-hover'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span data-design-text-token="label-lg">{item.label}</span>
                </button>
              );
            })}
            <div className="my-2 border-t border-primary-hover" />
            {SECONDARY_NAV.map((item) => {
              const isActive = activeBtnId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={`admin-nav-btn flex items-center gap-3 px-3.5 py-2 rounded-lg text-left text-label-sm ${
                    isActive ? 'bg-primary-hover text-on-primary' : 'text-primary-container hover:bg-primary-hover'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span data-design-text-token="label-sm">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-primary-hover">
          <Link to="/" className="flex items-center gap-2 text-label-sm text-primary-container hover:underline">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              open_in_new
            </span>
            <span data-design-text-token="label-sm">View Public Marketplace</span>
          </Link>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-surface border-b border-outline-variant px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((s) => !s)}
              className="lg:hidden p-2 rounded-lg border border-outline-variant text-on-surface"
              aria-label="Open admin menu"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                menu
              </span>
            </button>
            <h1 id="page-heading" className="font-headline text-title-lg text-on-surface" data-design-text-token="title-lg">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="px-3 py-1 rounded-full bg-surface-low border border-outline-variant text-label-sm text-on-surface-variant"
              data-design-text-token="label-sm"
            >
              {name}
            </span>
            <button className="text-sm font-bold" onClick={logout}>Sign out</button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 flex flex-col gap-8">
          {activeBtnId==='vehicles'?<AdminRequests/>:<strong className="bg-accent-container p-3 rounded-lg">Demo section · Mock data only. Changes are not saved.</strong>}
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <section id="tab-overview" className="admin-tab flex flex-col gap-8">
              {/* 8 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <article className="bg-surface rounded-lg border border-outline-variant p-5 flex flex-col gap-1.5">
                  <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Total Vehicles
                  </span>
                  <span className="font-headline text-headline-lg text-on-surface tabular-nums" data-design-text-token="headline-lg">
                    64
                  </span>
                </article>
                <article className="bg-surface rounded-lg border border-outline-variant p-5 flex flex-col gap-1.5">
                  <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Pending Approvals
                  </span>
                  <span className="font-headline text-headline-lg text-warning tabular-nums" data-design-text-token="headline-lg">
                    7
                  </span>
                </article>
                <article className="bg-surface rounded-lg border border-outline-variant p-5 flex flex-col gap-1.5">
                  <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Active Listings
                  </span>
                  <span className="font-headline text-headline-lg text-primary tabular-nums" data-design-text-token="headline-lg">
                    48
                  </span>
                </article>
                <article className="bg-surface rounded-lg border border-outline-variant p-5 flex flex-col gap-1.5">
                  <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Total Enquiries
                  </span>
                  <span className="font-headline text-headline-lg text-on-surface tabular-nums" data-design-text-token="headline-lg">
                    186
                  </span>
                </article>
                <article className="bg-surface rounded-lg border border-outline-variant p-5 flex flex-col gap-1.5">
                  <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Confirmed Bookings
                  </span>
                  <span className="font-headline text-headline-lg text-primary tabular-nums" data-design-text-token="headline-lg">
                    34
                  </span>
                </article>
                <article className="bg-surface rounded-lg border border-outline-variant p-5 flex flex-col gap-1.5">
                  <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Total Rental Value
                  </span>
                  <span className="font-headline text-headline-lg text-on-surface tabular-nums" data-design-text-token="headline-lg">
                    ₹11,40,000
                  </span>
                </article>
                <article className="bg-surface rounded-lg border border-outline-variant p-5 flex flex-col gap-1.5">
                  <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Moveon Commission (15%)
                  </span>
                  <span className="font-headline text-headline-lg text-primary tabular-nums" data-design-text-token="headline-lg">
                    ₹1,71,000
                  </span>
                </article>
                <article className="bg-surface rounded-lg border border-outline-variant p-5 flex flex-col gap-1.5">
                  <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                    Pending Owner Payouts
                  </span>
                  <span className="font-headline text-headline-lg text-on-surface tabular-nums" data-design-text-token="headline-lg">
                    ₹2,12,500
                  </span>
                </article>
              </div>

              {/* Revenue Chart + Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-surface rounded-xl border border-outline-variant p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-title text-title-lg text-on-surface" data-design-text-token="title-lg">
                      Monthly Rental Volume (₹)
                    </h2>
                    <span className="text-label-sm text-primary" data-design-text-token="label-sm">
                      Last 6 Months
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
                    {MONTHLY_VOLUME.map((bar) => {
                      const barClass =
                        bar.highlight === 'accent'
                          ? 'bg-accent'
                          : bar.highlight === 'primary'
                            ? 'bg-primary'
                            : 'bg-primary-container';
                      return (
                        <div key={bar.month} className="flex flex-col items-center gap-2 h-full justify-end">
                          <div className={`w-full ${barClass} rounded-t-md`} style={{ height: bar.height }} />
                          <span
                            className={`text-label-sm ${bar.month === 'Dec' ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}
                            data-design-text-token="label-sm"
                          >
                            {bar.month}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-surface rounded-xl border border-outline-variant p-6 flex flex-col gap-4">
                  <h2 className="font-title text-title-lg text-on-surface" data-design-text-token="title-lg">
                    Recent Activity
                  </h2>
                  <ul className="flex flex-col gap-3.5">
                    <li className="flex items-start justify-between gap-2 pb-3 border-b border-outline-variant">
                      <div>
                        <p className="text-body-md font-medium text-on-surface" data-design-text-token="body-md">
                          New owner listing submitted
                        </p>
                        <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                          Bistro Cruiser · Velachery, Chennai
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container text-label-sm shrink-0" data-design-text-token="label-sm">
                        Pending
                      </span>
                    </li>
                    <li className="flex items-start justify-between gap-2 pb-3 border-b border-outline-variant">
                      <div>
                        <p className="text-body-md font-medium text-on-surface" data-design-text-token="body-md">
                          Booking MOV-1042 confirmed
                        </p>
                        <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                          ₹50,000 · 15% Commission (₹7,500)
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-label-sm shrink-0" data-design-text-token="label-sm">
                        Paid
                      </span>
                    </li>
                    <li className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-body-md font-medium text-on-surface" data-design-text-token="body-md">
                          Event fleet enquiry received
                        </p>
                        <p className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                          IIT Madras Fest · 3 Food Trucks
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-accent-container text-on-accent-container text-label-sm shrink-0" data-design-text-token="label-sm">
                        New
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* TAB 2: VEHICLE LISTINGS */}
          {activeTab === 'vehicles' && activeBtnId!=='vehicles' && (
            <section id="tab-vehicles" className="admin-tab flex flex-col gap-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface p-4 rounded-xl border border-outline-variant">
                <input
                  id="veh-search"
                  type="search"
                  value={vehSearch}
                  onChange={(e) => setVehSearch(e.target.value)}
                  placeholder="Search vehicle title or city..."
                  className="px-4 py-2 rounded-DEFAULT border border-outline-variant text-body-md w-full sm:w-72"
                />
                <select
                  id="veh-status"
                  value={vehStatus}
                  onChange={(e) => setVehStatus(e.target.value)}
                  className="px-3.5 py-2 rounded-DEFAULT border border-outline-variant text-body-md"
                >
                  <option value="All">All Statuses</option>
                  <option value="Approved">Approved</option>
                  <option value="Pending">Pending Approval</option>
                </select>
              </div>
              <div className="bg-surface rounded-xl border border-outline-variant overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-low">
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Vehicle</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">City</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Daily Rate</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Status</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody id="admin-vehicles-body" className="divide-y divide-outline-variant">
                    {filteredVehicles.map((v) => (
                      <tr key={v.id}>
                        <td className="px-4 py-3.5 text-body-md font-medium">{v.name}</td>
                        <td className="px-4 py-3.5 text-body-md">{v.city}</td>
                        <td className="px-4 py-3.5 text-body-md tabular-nums">₹{v.daily.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3.5">
                          {v.status === 'Approved' ? (
                            <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-label-sm">
                              Approved
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container text-label-sm">
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {v.status === 'Pending' ? (
                            <button
                              type="button"
                              onClick={() => approveVehicle(v.id)}
                              className="px-3 py-1 rounded-full bg-primary text-on-primary text-label-sm"
                            >
                              Approve
                            </button>
                          ) : (
                            <span className="text-label-sm text-on-surface-variant">Live</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB 3: OWNER APPLICATIONS */}
          {activeTab === 'owners' && (
            <section id="tab-owners" className="admin-tab flex flex-col gap-5">
              <div className="bg-surface rounded-xl border border-outline-variant overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-low">
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Owner</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Contact</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Submitted Vehicle</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Verification</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Documents</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    <tr>
                      <td className="px-4 py-3.5 text-body-md font-medium">Karthik Sundaram</td>
                      <td className="px-4 py-3.5 text-body-md text-on-surface-variant">+91 98400 12345</td>
                      <td className="px-4 py-3.5 text-body-md">Urban Pro Food Truck</td>
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-label-sm">
                          Verified
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-label-sm text-primary">RC + FSSAI</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3.5 text-body-md font-medium">Meenakshi S.</td>
                      <td className="px-4 py-3.5 text-body-md text-on-surface-variant">+91 94431 88710</td>
                      <td className="px-4 py-3.5 text-body-md">Bistro Cruiser Truck</td>
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container text-label-sm">
                          Pending
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-label-sm text-primary">RC Uploaded</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB 4: CUSTOMER ENQUIRIES */}
          {activeTab === 'enquiries' && (
            <section id="tab-enquiries" className="admin-tab flex flex-col gap-5">
              <div className="bg-surface rounded-xl border border-outline-variant overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-low">
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Customer</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Vehicle</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Dates &amp; Type</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Budget</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Contact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    <tr>
                      <td className="px-4 py-3.5 text-body-md font-medium">Arjun Krishnan</td>
                      <td className="px-4 py-3.5 text-body-md">Urban Pro Food Truck</td>
                      <td className="px-4 py-3.5 text-body-md">Dec 10 – Jan 9 · Monthly</td>
                      <td className="px-4 py-3.5 text-body-md tabular-nums">₹54,000</td>
                      <td className="px-4 py-3.5">
                        <a href="https://wa.me/919840012345" className="px-3 py-1.5 rounded-full bg-primary text-on-primary text-label-sm">
                          WhatsApp
                        </a>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3.5 text-body-md font-medium">Divya Natarajan</td>
                      <td className="px-4 py-3.5 text-body-md">Mobile Kitchen Trailer</td>
                      <td className="px-4 py-3.5 text-body-md">Dec 20 – Dec 22 · Event</td>
                      <td className="px-4 py-3.5 text-body-md tabular-nums">₹12,000</td>
                      <td className="px-4 py-3.5">
                        <a href="https://wa.me/919840012345" className="px-3 py-1.5 rounded-full bg-primary text-on-primary text-label-sm">
                          WhatsApp
                        </a>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB 5: BOOKINGS */}
          {activeTab === 'bookings' && (
            <section id="tab-bookings" className="admin-tab flex flex-col gap-5">
              <div className="bg-surface rounded-xl border border-outline-variant overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-low">
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Booking ID</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Vehicle</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Customer</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Amount</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    <tr>
                      <td className="px-4 py-3.5 font-mono text-mono-sm">MOV-1042</td>
                      <td className="px-4 py-3.5 text-body-md font-medium">Urban Pro Food Truck</td>
                      <td className="px-4 py-3.5 text-body-md">Arjun Krishnan</td>
                      <td className="px-4 py-3.5 text-body-md tabular-nums">₹50,000</td>
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-label-sm">
                          Confirmed · Paid
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB 6: COMMISSION & PAYOUTS */}
          {activeTab === 'commission' && (
            <section id="tab-commission" className="admin-tab flex flex-col gap-6">
              <div className="bg-surface rounded-xl border border-outline-variant p-6 flex flex-col gap-5">
                <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                  Commission &amp; Owner Payout Calculator
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                      Booking Rental Value (₹)
                    </span>
                    <input
                      id="calc-rental"
                      type="number"
                      value={calcRental}
                      onChange={(e) => setCalcRental(parseFloat(e.target.value) || 0)}
                      className="px-4 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                      Moveon Commission (%)
                    </span>
                    <input
                      id="calc-pct"
                      type="number"
                      value={calcPct}
                      min={1}
                      max={50}
                      onChange={(e) => setCalcPct(parseFloat(e.target.value) || 0)}
                      className="px-4 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md tabular-nums"
                    />
                  </label>
                  <div className="p-3.5 rounded-lg bg-surface-low border border-outline-variant flex items-center justify-between">
                    <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                      Moveon Earnings:
                    </span>
                    <span id="calc-earnings" className="font-headline text-title-lg text-primary tabular-nums" data-design-text-token="title-lg">
                      ₹{calcEarnings.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-primary-container text-on-primary-container flex flex-wrap items-center justify-between gap-4">
                  <span className="text-body-md font-medium" data-design-text-token="body-md">
                    Net Owner Payable Amount
                  </span>
                  <span id="calc-payable" className="font-headline text-headline-md tabular-nums" data-design-text-token="headline-md">
                    ₹{calcPayable.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="bg-surface rounded-xl border border-outline-variant overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-low">
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Booking</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Rental Value</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Commission (15%)</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Owner Payable</th>
                      <th className="px-4 py-3 text-label-sm text-on-surface-variant uppercase">Payout Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    <tr>
                      <td className="px-4 py-3.5 font-mono text-mono-sm">MOV-1042</td>
                      <td className="px-4 py-3.5 text-body-md tabular-nums">₹50,000</td>
                      <td className="px-4 py-3.5 text-body-md text-primary tabular-nums">₹7,500</td>
                      <td className="px-4 py-3.5 text-body-md font-semibold tabular-nums">₹42,500</td>
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container text-label-sm">
                          Scheduled
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
