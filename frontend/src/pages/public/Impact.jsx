import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Building2, HeartHandshake, Leaf, Recycle, Scale, UtensilsCrossed } from 'lucide-react';
import DemoBanner from '../../components/common/DemoBanner';
import SmartImage from '../../components/common/SmartImage';
import ChartCard from '../../components/dashboard/ChartCard';
import StatCard from '../../components/dashboard/StatCard';
import NatureBackground from '../../components/backgrounds/NatureBackground';
import OrganicShapes from '../../components/backgrounds/OrganicShapes';
import { FOODLOOP_IMAGES } from '../../assets/images';
import {
  ADMIN_PLATFORM_ACTIVITY,
  FOOD_WASTE_TRENDS,
  LANDING_IMPACT_STATS,
} from '../../data/mockAnalytics';

const ICONS = {
  rescued: Scale,
  meals: UtensilsCrossed,
  donors: Building2,
  ngos: HeartHandshake,
};

export default function Impact() {
  return (
    <div className="bg-[#F7F5EC]">
      {/* Deep Forest Impact Hero */}
      <NatureBackground
        variant="hero-forest"
        pattern="leaves"
        className="-mt-[100px] sm:-mt-[108px] pt-[128px] sm:pt-[144px]"
      >
        <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#8ABF69]">
              <Leaf className="h-3.5 w-3.5" />
              Small Actions. Meaningful Impact. · Illustrative Demo Data
            </span>
            <h1 className="text-3xl font-extrabold text-white sm:text-5xl">
              Measuring Food Rescued &amp; Community Nourishment
            </h1>
            <p className="text-sm leading-relaxed text-[#d7e6da] sm:text-base">
              FoodLoop helps cities reduce avoidable food waste while connecting surplus kitchens
              with neighborhood shelters. Every number and chart below is illustrative demo data
              prepared for Phase 2 frontend presentation.
            </p>
          </div>
        </div>
        <OrganicShapes fill="#F7F5EC" />
      </NatureBackground>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">

        <DemoBanner message="All impact figures, participation counts, and monthly charts on this page are illustrative DEMO DATA, not real platform achievements." />

        {/* 4 Impact Stat Cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {LANDING_IMPACT_STATS.map((stat, idx) => {
            const Icon = ICONS[stat.id] || Scale;
            return (
              <StatCard
                key={stat.id}
                label={`${stat.label} (Demo)`}
                value={stat.value}
                subtext={stat.subtext}
                icon={Icon}
                accent={idx === 0}
              />
            );
          })}
        </div>

        {/* Monthly Charts */}
        <div className="grid gap-6 lg:grid-cols-12">
          <ChartCard
            title="Monthly Food Rescued vs. Expired (Demo)"
            subtitle="Illustrative 6-month surplus recovery trend in kilograms"
            badge="DEMO DATA"
            className="lg:col-span-7"
          >
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={FOOD_WASTE_TRENDS} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="impactRescued" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#164B35" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#164B35" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E5EAE3', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="rescuedKg"
                    name="Food Rescued (kg)"
                    stroke="#164B35"
                    strokeWidth={2.5}
                    fill="url(#impactRescued)"
                  />
                  <Area
                    type="monotone"
                    dataKey="wastedKg"
                    name="Unclaimed / Expired (kg)"
                    stroke="#D97706"
                    strokeWidth={2}
                    fill="#FEF3C7"
                    fillOpacity={0.35}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard
            title="Donor & NGO Participation (Demo)"
            subtitle="Sample monthly partner growth"
            badge="DEMO DATA"
            className="lg:col-span-5"
          >
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ADMIN_PLATFORM_ACTIVITY} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E5EAE3', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="donors" name="Active Donors" fill="#164B35" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="ngos" name="NGO Partners" fill="#8ABF69" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        {/* Sustainability & Environmental Benefits */}
        <section className="grid items-center gap-8 rounded-3xl border border-[#E5EAE3] bg-white p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2E8] px-3 py-1 text-xs font-semibold text-[#164B35]">
              <Recycle className="h-3.5 w-3.5 text-[#2E7650]" />
              Environmental Benefits
            </div>
            <h2 className="text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
              Why surplus food redistribution matters for sustainability
            </h2>
            <p className="text-sm leading-relaxed text-[#4E5C53]">
              Food waste discarded in landfills decomposes anaerobically and generates methane, a
              potent greenhouse gas. Redirecting safe, edible surplus to communities conserves the
              water, energy, and agricultural effort invested in producing that food.
            </p>
            <ul className="space-y-2 text-xs text-[#202B25]">
              <li>• Reduces avoidable landfill methane emissions (illustrative sustainability goal).</li>
              <li>• Maximizes value of freshly prepared meals and seasonal produce.</li>
              <li>• Encourages transparent waste auditing across partner kitchens.</li>
            </ul>
          </div>

          <div className="lg:col-span-6">
            <SmartImage
              src={FOODLOOP_IMAGES.sustainableHarvestLandscape}
              alt="Lush terraced green agricultural fields in golden-hour sunlight"
              className="h-72 w-full rounded-2xl sm:h-80"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
