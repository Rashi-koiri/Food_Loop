import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Compass,
  FileBarChart2,
  HeartHandshake,
  History,
  LayoutDashboard,
  LogOut,
  Package,
  PlusCircle,
  Route,
  Settings,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  X,
} from 'lucide-react';
import Logo from '../common/Logo';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

const DONOR_LINKS = [
  { label: 'Overview', to: '/donor/dashboard', icon: LayoutDashboard, end: true },
  { label: 'My Donations', to: '/donor/donations', icon: Package, end: true },
  { label: 'Add Donation', to: '/donor/add-donation', icon: PlusCircle },
  { label: 'Donation History', to: '/donor/donations?tab=history', icon: History },
  { label: 'Tracking', to: '/donor/tracking', icon: Route },
  { label: 'Live Map', to: '/map', icon: Compass },
  { label: 'Impact', to: '/donor/impact', icon: Sparkles },
  { label: 'Settings', to: '/donor/settings', icon: Settings },
];

const NGO_LINKS = [
  { label: 'Overview', to: '/ngo/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Discover Food', to: '/ngo/discover', icon: Compass },
  { label: 'Live Map', to: '/map', icon: Route },
  { label: 'My Requests', to: '/ngo/requests', icon: ClipboardList, end: true },
  { label: 'Active Pickups', to: '/ngo/tracking', icon: Truck },
  { label: 'Completed Donations', to: '/ngo/requests?tab=completed', icon: CheckCircle2 },
  { label: 'Impact Reports', to: '/ngo/impact', icon: FileBarChart2 },
  { label: 'Settings', to: '/ngo/settings', icon: Settings },
];

const ADMIN_SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'donors', label: 'Donors', icon: Building2 },
  { id: 'ngos', label: 'NGOs', icon: HeartHandshake },
  { id: 'donations', label: 'Donations', icon: Package },
  { id: 'verification', label: 'Verification', icon: ShieldCheck },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  role = 'donor',
  isOpen,
  onClose,
  activeAdminSection,
  onSelectAdminSection,
}) {
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const links = role === 'ngo' ? NGO_LINKS : DONOR_LINKS;
  const roleLabel =
    role === 'ngo' ? 'NGO Partner Portal' : role === 'admin' ? 'Admin Operations' : 'Donor Portal';

  const handleLogout = async () => {
    await logout();
    addToast('Signed out of your demo session.', 'info');
    navigate('/login');
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#103B2B]/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col bg-[#103B2B] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Logo light size="sm" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pt-5 pb-2">
          <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#8ABF69]">
            {roleLabel}
          </span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Dashboard navigation">
          {role === 'admin' && onSelectAdminSection ? (
            <>
              {ADMIN_SECTIONS.map((item) => {
                const Icon = item.icon;
                const active = activeAdminSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectAdminSection(item.id);
                      onClose?.();
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#2E7650] text-white shadow-sm'
                        : 'text-[#d1e0d4] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <div className="pt-3 mt-3 border-t border-white/10">
                <NavLink
                  to="/ai-insights"
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#d1e0d4] hover:bg-white/10 hover:text-white"
                >
                  <Sparkles className="h-4.5 w-4.5 shrink-0" />
                  <span>FoodLoop Intelligence</span>
                </NavLink>
              </div>
            </>
          ) : (
            links.map((item) => {
              const Icon = item.icon;
              const hasQuery = item.to.includes('?');
              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive && !hasQuery
                        ? 'bg-[#2E7650] text-white shadow-sm'
                        : 'text-[#d1e0d4] hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })
          )}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-3">
          {user && (
            <div className="rounded-xl bg-white/5 px-3 py-2.5">
              <p className="truncate text-xs font-semibold text-white">
                {user.organizationName || user.name}
              </p>
              <p className="truncate text-[11px] text-[#b4c8b8]">{user.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#d1e0d4] transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
