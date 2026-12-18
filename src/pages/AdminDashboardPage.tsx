import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminGate, AdminRequests } from '../components/AdminRequests';
import { useInbox } from '../services/useInbox';
import { EnquiryInbox } from '../components/EnquiryInbox';
const PRIMARY_NAV = [
  { id: 'vehicles', label: 'Vehicle Listings', icon: 'local_shipping' },
  { id: 'enquiries', label: 'Customer Enquiries', icon: 'forum' },
] as const;
type AdminTabId = (typeof PRIMARY_NAV)[number]['id'];
export function AdminDashboardPage() {
  return <AdminGate>{(name, logout) => <Dashboard name={name} logout={logout} />}</AdminGate>;
}
function Dashboard({ name, logout }: { name: string; logout: () => void }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTabId>('vehicles');
  const inbox = useInbox();
  function handleNavClick(item: (typeof PRIMARY_NAV)[number]) {
    setActiveTab(item.id);
    setSidebarOpen(false);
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
              <span
                className="font-headline text-headline-md tracking-tight"
                data-design-text-token="headline-md"
              >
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
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={`admin-nav-btn flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left text-label-lg ${
                    isActive
                      ? 'bg-primary-hover text-on-primary'
                      : 'text-primary-container hover:bg-primary-hover'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span data-design-text-token="label-lg">
                    {item.label}{' '}
                    {item.id === 'enquiries' && inbox.count > 0 && (
                      <strong className="rounded-full bg-primary-container text-primary px-2">
                        {inbox.count} new
                      </strong>
                    )}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-primary-hover">
          <Link
            to="/"
            className="flex items-center gap-2 text-label-sm text-primary-container hover:underline"
          >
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
            <h1
              id="page-heading"
              className="font-headline text-title-lg text-on-surface"
              data-design-text-token="title-lg"
            >
              {activeTab === 'vehicles' ? 'Vehicle Listings' : 'Customer Enquiries'}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="px-3 py-1 rounded-full bg-surface-low border border-outline-variant text-label-sm text-on-surface-variant"
              data-design-text-token="label-sm"
            >
              {name}
            </span>
            <button className="text-sm font-bold" onClick={logout}>
              Sign out
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-8 flex flex-col gap-8">
          {activeTab === 'vehicles' ? (
            <AdminRequests />
          ) : (
            <>
              {inbox.error && (
                <p role="alert">
                  {inbox.error} <button onClick={inbox.refresh}>Retry</button>
                </p>
              )}
              {inbox.ready ? (
                <EnquiryInbox items={inbox.items} refresh={inbox.refresh} />
              ) : (
                !inbox.error && <p role="status">Loading enquiries…</p>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
