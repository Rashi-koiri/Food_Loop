import { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import Logo from '../common/Logo';
import Button from '../common/Button';

export default function MobileNavigation({
  isOpen,
  onClose,
  links,
  isAuthenticated,
  user,
  dashboardPath,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[60] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#103B2B]/30 backdrop-blur-[3px]"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Floating Frosted Glass Panel */}
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            style={{
              background:
                'linear-gradient(155deg, rgba(247, 245, 236, 0.90) 0%, rgba(234, 242, 232, 0.86) 100%)',
              backdropFilter: 'blur(24px) saturate(165%)',
              WebkitBackdropFilter: 'blur(24px) saturate(165%)',
              border: '1px solid rgba(255, 255, 255, 0.72)',
              boxShadow:
                '0 20px 50px -12px rgba(16, 59, 43, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
            }}
            className="fixed inset-x-3 top-4 mx-auto flex max-h-[calc(100vh-2rem)] max-w-md flex-col overflow-hidden rounded-[22px]"
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#164B35]/10 px-5">
              <Logo size="sm" />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/70 bg-white/60 text-[#164B35] transition-colors hover:bg-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav
              className="flex-1 space-y-1 overflow-y-auto px-4 py-4"
              aria-label="Mobile primary navigation"
            >
              {links.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `block rounded-xl px-4 py-3 text-sm transition-colors ${
                      isActive
                        ? 'bg-[#8ABF69]/28 font-semibold text-[#164B35] border border-[#2E7650]/15'
                        : 'font-medium text-[#164B35]/85 hover:bg-[#164B35]/6 hover:text-[#164B35]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="shrink-0 space-y-2.5 border-t border-[#164B35]/10 bg-white/45 p-4">
              {isAuthenticated && user ? (
                <Link to={dashboardPath} onClick={onClose} className="block">
                  <Button fullWidth>Open Dashboard</Button>
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link to="/login" onClick={onClose} className="block">
                    <Button
                      variant="outline"
                      fullWidth
                      className="border-[#164B35]/20 bg-white/75 text-[#164B35]"
                    >
                      Login
                    </Button>
                  </Link>
                  <Link to="/register" onClick={onClose} className="block">
                    <Button fullWidth className="shadow-sm">
                      Get Started
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
