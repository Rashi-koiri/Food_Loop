import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Button from '../common/Button';

export default function CTASection() {
  return (
    <section className="bg-[#F7F5EC] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="fl-gradient-hero relative overflow-hidden rounded-3xl px-6 py-12 text-center text-white shadow-xl sm:px-12 sm:py-16">
          <div className="relative z-10 mx-auto max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8ABF69]">
              Ready to make a difference?
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">
              Every shared meal moves us closer to zero food waste.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#dceadf] sm:text-base">
              Join the FoodLoop prototype today. Try the Donor, NGO, or Admin portals with local
              demo accounts — no backend setup required.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link to="/register">
                <Button variant="accent" size="lg" iconRight={ArrowRight}>
                  Get Started Free
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:border-white/40"
                >
                  Sign In to Demo
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
