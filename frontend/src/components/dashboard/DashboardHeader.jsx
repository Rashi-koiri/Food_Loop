import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronRight, LogOut, Menu, Settings, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getInitials } from '../../utils/formatters';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

const DEMO_NOTIFICATIONS = [
  { id: 'n1', title: 'Pickup window confirmed', detail: 'Asha Annadaan Foundation · 6:30 PM', time: '12m ago', unread: true },
  { id: 'n2', title: 'New nearby surplus listed', detail: '28 kg Rice & Veg Curry · Indiranagar', time: '45m ago', unread: true },
  { id: 'n3', title: 'Redistribution completed', detail: '90 meals served at Asha Night Shelter', time: '1d ago', unread: false },
];

export default function DashboardHeader({
  title,
  subtitle,
  breadcrumbs = [],
  onMenuClick,
  actions,
}) {
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState(DEMO_NOTIFICATIONS);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const settingsPath =
    user?.role === 'ngo' ? '/ngo/settings' : '/donor/settings';

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    addToast('Signed out of your demo session.', 'info');
    navigate('/login');
  };

  return (
    <header
      ref={containerRef}
      className="sticky top-0 z-30 border-b border-[#E5EAE3] bg-[#F7F5EC]/95 backdrop-blur-md"
    >
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation sidebar"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5EAE3] bg-white text-[#164B35] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            {breadcrumbs.length > 0 && (
              <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1 text-[11px] text-[#78847B]">
                {breadcrumbs.map((crumb, idx) => (
                  <span key={crumb.label} className="inline-flex items-center gap-1">
                    {idx > 0 && <ChevronRight className="h-3 w-3" />}
                    {crumb.to ? (
                      <Link to={crumb.to} className="hover:text-[#164B35]">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="font-medium text-[#2E7650]">{crumb.label}</span>
                    )}
                  </span>
                ))}
              </nav>
            )}
            <h1 className="truncate text-lg font-extrabold text-[#103B2B] sm:text-xl">
              {title}
            </h1>
            {subtitle && !breadcrumbs.length && (
              <p className="hidden truncate text-xs text-[#78847B] sm:block">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          {actions}

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((p) => !p);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5EAE3] bg-white text-[#202B25] transition-colors hover:border-[#cdd8ca] hover:text-[#164B35]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#2E7650]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E5EAE3] bg-white p-3 shadow-xl z-50">
                <div className="flex items-center justify-between border-b border-[#E5EAE3] pb-2 mb-2">
                  <span className="text-xs font-bold text-[#103B2B]">Notifications (Demo)</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
                      }
                      className="text-[11px] font-semibold text-[#2E7650] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <ul className="space-y-1.5">
                  {notifications.map((n) => (
                    <li
                      key={n.id}
                      className={`rounded-xl p-2.5 text-xs ${
                        n.unread ? 'bg-[#EAF2E8]/70' : 'bg-[#F4F6F1]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-[#202B25]">{n.title}</p>
                        <span className="text-[10px] text-[#78847B]">{n.time}</span>
                      </div>
                      <p className="mt-0.5 text-[#5A675E]">{n.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Profile Menu */}
          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-full border border-[#E5EAE3] bg-white py-1 pl-1 pr-2.5 text-xs font-medium text-[#202B25] hover:border-[#cdd8ca]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#164B35] text-[11px] font-bold text-white">
                  {getInitials(user.name)}
                </span>
                <span className="hidden max-w-[120px] truncate sm:inline">{user.name}</span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E5EAE3] bg-white p-2 shadow-xl z-50">
                  <div className="border-b border-[#E5EAE3] px-3 py-2 mb-1">
                    <p className="truncate text-xs font-bold text-[#103B2B]">{user.name}</p>
                    <p className="truncate text-[11px] text-[#78847B]">{user.email}</p>
                  </div>
                  <Link
                    to={settingsPath}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#202B25] hover:bg-[#EAF2E8] hover:text-[#164B35]"
                  >
                    <Settings className="h-3.5 w-3.5" /> Account Settings
                  </Link>
                  <Link
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#202B25] hover:bg-[#EAF2E8] hover:text-[#164B35]"
                  >
                    <User className="h-3.5 w-3.5" /> Public Home
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2]"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
