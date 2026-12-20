import { Link } from 'react-router-dom';
import { Globe, Mail, MapPin, Phone, Share2 } from 'lucide-react';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="bg-[#103B2B] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Logo light />
            <p className="text-sm leading-relaxed text-[#d7e5d9]">
              Give Food a Second Life. Connecting surplus food donors with trusted NGOs to reduce
              food waste and nourish local communities.
            </p>
            <p className="inline-block rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-[#8ABF69]">
              Phase 2 Frontend · Demo Data
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <Link
                to="/"
                aria-label="FoodLoop Home"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#d7e5d9] transition-colors hover:bg-white/15 hover:text-white"
              >
                <Globe className="h-4 w-4" />
              </Link>
              <Link
                to="/impact"
                aria-label="FoodLoop Our Impact"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#d7e5d9] transition-colors hover:bg-white/15 hover:text-white"
              >
                <Share2 className="h-4 w-4" />
              </Link>
              <Link
                to="/contact"
                aria-label="Contact FoodLoop"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#d7e5d9] transition-colors hover:bg-white/15 hover:text-white"
              >
                <Mail className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[#8ABF69]">
              Explore
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#d7e5d9]">
              <li><Link to="/" className="hover:text-white">Home</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link to="/for-donors" className="hover:text-white">For Donors</Link></li>
              <li><Link to="/for-ngos" className="hover:text-white">For NGOs</Link></li>
              <li><Link to="/impact" className="hover:text-white">Our Impact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[#8ABF69]">
              Company & Portals
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#d7e5d9]">
              <li><Link to="/about" className="hover:text-white">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
              <li><Link to="/discover" className="hover:text-white">Discover Food Map</Link></li>
              <li><Link to="/login" className="hover:text-white">Login</Link></li>
              <li><Link to="/register" className="hover:text-white">Get Started</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[#8ABF69]">
              Contact Placeholder
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-[#d7e5d9]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8ABF69]" />
                <span>FoodLoop Demo Hub, City Operations Placeholder</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#8ABF69]" />
                <span>contact@foodloop.example</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#8ABF69]" />
                <span>+91 00000 00000 (Placeholder)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#b8cbbd] sm:flex-row">
          <p>© {new Date().getFullYear()} FoodLoop. Prototype frontend for Phase 2 development.</p>
          <p>All statistics, listings, and contact details shown are illustrative demo placeholders.</p>
        </div>
      </div>
    </footer>
  );
}
