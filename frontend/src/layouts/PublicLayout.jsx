import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import PublicNavbar from '../components/navigation/PublicNavbar';
import Footer from '../components/common/Footer';

export default function PublicLayout({ children }) {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5EC]">
      <PublicNavbar />
      <main className="flex-1 pt-[100px] sm:pt-[108px]">
        {children ?? <Outlet />}
      </main>
      <Footer />
    </div>
  );
}
