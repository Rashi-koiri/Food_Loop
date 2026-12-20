import { Link } from 'react-router-dom';
import { ArrowRight, Leaf, Recycle, ShieldCheck } from 'lucide-react';
import Button from '../common/Button';

export default function SustainabilityImpact() {
  return (
    <section className="border-t border-[#E5EAE3] bg-[#F4F6F1] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-[#E5EAE3] bg-white p-2 shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80"
                alt="Fresh produce and sustainable food redistribution"
                className="h-80 w-full rounded-2xl object-cover sm:h-[420px]"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2E8] px-3 py-1 text-xs font-semibold text-[#164B35]">
              <Leaf className="h-3.5 w-3.5 text-[#2E7650]" />
              Editorial · Sustainability Impact
            </span>

            <h2 className="text-3xl font-extrabold leading-tight text-[#103B2B] sm:text-4xl">
              Rescuing surplus food is one of the fastest climate &amp; community wins.
            </h2>

            <p className="text-sm leading-relaxed text-[#4E5C53] sm:text-base">
              When edible surplus from events, bakeries, and kitchens is diverted before spoilage,
              cities avoid landfill methane emissions while nourishing local shelters with dignity.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E5EAE3] bg-white p-4">
                <Recycle className="h-5 w-5 text-[#2E7650]" />
                <h3 className="mt-2.5 text-sm font-bold text-[#103B2B]">Lower Carbon Footprint</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5A675E]">
                  Illustrative tracking estimates avoided CO₂e per kilogram of rescued surplus.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5EAE3] bg-white p-4">
                <ShieldCheck className="h-5 w-5 text-[#2E7650]" />
                <h3 className="mt-2.5 text-sm font-bold text-[#103B2B]">Dignified Handoffs</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5A675E]">
                  Structured safety notes, storage conditions, and clear pickup windows.
                </p>
              </div>
            </div>

            <div className="pt-1">
              <Link to="/discover">
                <Button variant="outline" iconRight={ArrowRight}>
                  Explore Live Demo Map
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
