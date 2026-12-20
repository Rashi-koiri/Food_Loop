import { Building2, HeartHandshake, Scale, UtensilsCrossed } from 'lucide-react';
import { LANDING_IMPACT_STATS } from '../../data/mockAnalytics';

const ICONS = {
  rescued: Scale,
  meals: UtensilsCrossed,
  donors: Building2,
  ngos: HeartHandshake,
};

export default function ImpactStats() {
  return (
    <section id="impact" className="border-y border-[#E4E9E2] bg-white py-12 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7650]">
            Platform Reach Snapshot
          </p>
          <span className="inline-flex items-center rounded-full border border-[#d6e2d3] bg-[#EAF2E8] px-3 py-1 text-[11px] font-semibold text-[#164B35]">
            DEMO / Illustrative Statistics
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {LANDING_IMPACT_STATS.map((stat) => {
            const Icon = ICONS[stat.id] || Scale;
            return (
              <div
                key={stat.id}
                className="rounded-2xl border border-[#E4E9E2] bg-[#F7F5EC]/60 p-5 transition-colors hover:border-[#cdd8ca]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF2E8] text-[#164B35]">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-4 font-[Manrope] text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#202B25]">{stat.label}</p>
                <p className="mt-0.5 text-xs text-[#78847B]">{stat.subtext}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
