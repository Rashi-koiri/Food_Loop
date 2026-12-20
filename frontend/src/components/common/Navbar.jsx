import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from './Logo';
import Button from './Button';
import { useAuth } from '../../hooks/useAuth';

const NAV_LINKS = [
  { label: 'Home', to: '/#top' },
  { label: 'How it works', to: '/#how-it-works' },
  { label: 'Donors', to: '/#for-donors' },
  { label: 'NGOs', to: '/#for-ngos' },
  { label: 'Our impact', to: '/#impact' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user, getDashboardPathForRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavClick = (to) => {
    setMobileOpen(false);
    if (to.startsWith('/#')) {
      const hash = to.slice(2);
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#E4E9E2]/90 bg-[#F7F5EC]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNavClick(item.to)}
              className="text-sm font-medium text-[#202B25]/80 transition-colors hover:text-[#164B35]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-3">
          {isAuthenticated && user ? (
            <Link to={getDashboardPathForRole(user.role)}>
              <Button size="sm">Open Dashboard</Button>
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-2 text-sm font-medium text-[#164B35] hover:text-[#2E7650]"
              >
                Login
              </Link>
              <Link to="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-xl border border-[#E4E9E2] bg-white p-2 text-[#164B35] lg:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-[#E4E9E2] bg-white px-4 pb-5 pt-3 shadow-lg lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.to)}
                className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#202B25] hover:bg-[#EAF2E8] hover:text-[#164B35]"
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-[#E4E9E2] pt-4">
            {isAuthenticated && user ? (
              <Link to={getDashboardPathForRole(user.role)} onClick={() => setMobileOpen(false)}>
                <Button fullWidth>Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" fullWidth>
                    Login
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button fullWidth>Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
