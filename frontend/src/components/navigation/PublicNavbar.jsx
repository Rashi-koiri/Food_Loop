import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Logo from '../common/Logo';
import Button from '../common/Button';
import MobileNavigation from './MobileNavigation';
import { useAuth } from '../../hooks/useAuth';

export const PUBLIC_NAV_LINKS = [
  { label: 'Home', to: '/', end: true },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'For Donors', to: '/for-donors' },
  { label: 'For NGOs', to: '/for-ngos' },
  { label: 'Our Impact', to: '/impact' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

const DARK_HERO_ROUTES = ['/', '/for-donors', '/impact'];

export default function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const { isAuthenticated, user, getDashboardPathForRole } = useAuth();
  const dashboardPath = user ? getDashboardPathForRole(user.role) : '/login';
  const overDarkHero = !scrolled && DARK_HERO_ROUTES.includes(pathname);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const glassStyle = {
    background: scrolled ? 'rgba(247, 245, 236, 0.24)' : 'rgba(247, 245, 236, 0.16)',
    backdropFilter: 'blur(18px) saturate(150%)',
    WebkitBackdropFilter: 'blur(18px) saturate(150%)',
    border: '1px solid rgba(255, 255, 255, 0.22)',
    boxShadow: '0 8px 32px rgba(22, 75, 53, 0.06)',
  };

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-[20px] sm:px-6">
        <header
          style={glassStyle}
          className="pointer-events-auto mx-auto flex h-[76px] w-[94%] max-w-[1440px] items-center justify-between gap-4 rounded-[22px] px-4 transition-all duration-200 sm:px-7"
        >
          {/* Left: FoodLoop Brand */}
          <div className="shrink-0">
            <Logo light={overDarkHero} />
          </div>

          {/* Center: Multi-Page Navigation */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1" aria-label="Primary navigation">
            {PUBLIC_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-full px-2.5 py-2 text-[13px] xl:px-3.5 xl:text-sm transition-colors duration-200 whitespace-nowrap ${
                    overDarkHero
                      ? isActive
                        ? 'bg-white/20 font-semibold text-white'
                        : 'font-medium text-[#FAF9F3]/90 hover:bg-white/12 hover:text-white'
                      : isActive
                        ? 'bg-[#8ABF69]/18 font-semibold text-[#164B35]'
                        : 'font-medium text-[#164B35]/90 hover:bg-[#164B35]/8 hover:text-[#164B35]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Login & Get Started */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            {isAuthenticated && user ? (
              <Link to={dashboardPath}>
                <Button size="sm" className="rounded-xl shadow-[0_6px_16px_-4px_rgba(22,75,53,0.32)]">
                  Open Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors duration-200 ${
                    overDarkHero
                      ? 'text-[#FAF9F3] hover:bg-white/12'
                      : 'text-[#164B35] hover:bg-[#164B35]/8'
                  }`}
                >
                  Login
                </Link>
                <Link to="/register">
                  <Button
                    size="sm"
                    variant={overDarkHero ? 'accent' : 'primary'}
                    className="rounded-xl shadow-[0_6px_16px_-4px_rgba(22,75,53,0.35)]"
                  >
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors lg:hidden ${
              overDarkHero
                ? 'border-white/30 bg-white/15 text-white hover:bg-white/25'
                : 'border-white/70 bg-white/60 text-[#164B35] hover:bg-white/90'
            }`}
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>
      </div>

      <MobileNavigation
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        links={PUBLIC_NAV_LINKS}
        isAuthenticated={isAuthenticated}
        user={user}
        dashboardPath={dashboardPath}
      />
    </>
  );
}
