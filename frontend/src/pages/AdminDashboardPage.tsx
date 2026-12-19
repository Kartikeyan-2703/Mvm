import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AdminGate, AdminRequests } from '../components/AdminRequests';
import { useInbox } from '../services/useInbox';
import { Operations } from '../components/Operations';
import { tabs as PRIMARY_NAV, type Filters, type ResponseData } from '../services/operations';
import { admin } from '../services/admin';
export function AdminDashboardPage() {
  return <AdminGate>{(name, logout) => <Dashboard name={name} logout={logout} />}</AdminGate>;
}
function Dashboard({ name, logout }: { name: string; logout: () => void }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [access, setAccess] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [vehicleView, setView] = useState('requests');
  const [unreadNotices, setUnreadNotices] = useState(0);
  const [savedFilters, setSavedFilters] = useState<Record<string, Filters>>({});
  const [jumpTick, setJumpTick] = useState(0);
  const refreshNotices = (p: string[]) => {
    if (!p.includes('notifications')) return;
    admin<ResponseData>('ops/notifications')
      .then((d) => setUnreadNotices(d.rows.filter((r) => !r.read).length))
      .catch(() => {});
  };
  useEffect(() => {
    admin<string[]>('ops/access')
      .then((p) => {
        setAccess(p);
        setActiveTab(PRIMARY_NAV.find((t) => p.includes(t.id))?.id || '');
        refreshNotices(p);
      })
      .catch((e) => setError(e.message));
  }, []);
  const inbox = useInbox(access.includes('enquiries'));
  function handleNavClick(item: (typeof PRIMARY_NAV)[number]) {
    inbox.refresh();
    refreshNotices(access);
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
        } lg:flex lg:w-64 lg:shrink-0 bg-primary text-on-primary flex-col justify-between min-h-screen p-5 overflow-y-auto print:hidden`}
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
            {PRIMARY_NAV.filter((t) => access.includes(t.id)).map((item) => {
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
                      <strong className="inline-block rounded-full whitespace-nowrap bg-primary-container text-primary px-2">
                        {inbox.count} new
                      </strong>
                    )}
                    {item.id === 'notifications' && unreadNotices > 0 && (
                      <strong className="inline-block rounded-full whitespace-nowrap bg-primary-container text-primary px-2">
                        {unreadNotices} unread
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
        <header className="print:hidden bg-surface border-b border-outline-variant px-4 sm:px-8 h-16 flex items-center justify-between gap-2">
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
              {PRIMARY_NAV.find((t) => t.id === activeTab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="hidden sm:inline px-3 py-1 rounded-full bg-surface-low border border-outline-variant text-label-sm text-on-surface-variant"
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
          {error && <p role="alert">{error}</p>}
          {activeTab === 'vehicles' && (
            <div className="requests flex gap-2 flex-wrap">
              {[
                ...(access.includes('owners') ? [['requests', 'Listing requests']] : []),
                ['fleet', 'All Vehicles'],
                ['submitted', 'Pending Approvals'],
                ['drafts', 'Drafts'],
                ['more_info_required', 'Needs Correction'],
                ['published', 'Published'],
                ['rejected', 'Rejected'],
                ['inactive', 'Inactive'],
                ['featured', 'Featured Vehicles'],
                ['archived', 'Archived'],
              ].map(([v, label]) => (
                <button className={v === vehicleView ? 'solid' : ''} key={v} onClick={() => setView(v)}>
                  {label}
                </button>
              ))}
            </div>
          )}
          {access.length ? (
            activeTab === 'vehicles' && vehicleView === 'requests' && access.includes('owners') ? (
              <AdminRequests />
            ) : (
              <Operations
                key={activeTab + vehicleView + ':' + jumpTick}
                access={access}
                initial={
                  activeTab === 'vehicles' ? (vehicleView === 'drafts' ? 'drafts' : 'fleet') : activeTab
                }
                view={activeTab === 'vehicles' ? (vehicleView === 'requests' ? 'fleet' : vehicleView) : ''}
                initialFilters={
                  savedFilters[activeTab + ':' + (activeTab === 'vehicles' ? vehicleView : '')]
                }
                onFiltersChange={(filters) => {
                  const k = activeTab + ':' + (activeTab === 'vehicles' ? vehicleView : '');
                  setSavedFilters((prev) => ({ ...prev, [k]: filters }));
                }}
                onJump={(targetSection, targetFilters) => {
                  if (targetSection === 'fleet') {
                    const st = targetFilters.status || '';
                    const v =
                      st === 'submitted,under_review'
                        ? 'submitted'
                        : st === 'more_info_required'
                          ? 'more_info_required'
                          : st === 'published'
                            ? 'published'
                            : st === 'archived'
                              ? 'archived'
                              : 'fleet';
                    setSavedFilters((prev) => ({ ...prev, ['vehicles:' + v]: targetFilters }));
                    setView(v);
                    setActiveTab('vehicles');
                  } else {
                    setSavedFilters((prev) => ({ ...prev, [targetSection + ':']: targetFilters }));
                    setActiveTab(targetSection);
                  }
                  setJumpTick((n) => n + 1);
                }}
                onNoticeRead={() => refreshNotices(access)}
              />
            )
          ) : (
            <p>No accessible sections.</p>
          )}
        </main>
      </div>
    </div>
  );
}
