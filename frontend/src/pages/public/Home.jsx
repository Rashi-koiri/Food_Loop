import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Compass, Route, Sparkles } from 'lucide-react';
import Hero from '../../components/landing/Hero';
import ImpactStats from '../../components/landing/ImpactStats';
import CTASection from '../../components/landing/CTASection';
import Button from '../../components/common/Button';
import SectionBackground from '../../components/backgrounds/SectionBackground';

const PROCESS_PREVIEW = [
  { num: '01', title: 'List Surplus', desc: 'Donors post available food with freshness & pickup windows.' },
  { num: '02', title: 'Discover Nearby', desc: 'Verified NGOs browse live listings on OpenStreetMap.' },
  { num: '03', title: 'Claim & Collect', desc: 'NGOs reserve batches and coordinate volunteer pickup.' },
  { num: '04', title: 'Track Impact', desc: 'Every redistribution is tracked through community delivery.' },
];

const PLATFORM_BENEFITS = [
  { icon: Compass, title: 'Location-Based Matching', desc: 'Interactive map connects nearby donors and NGOs quickly.' },
  { icon: Route, title: 'End-to-End Tracking', desc: '5-stage timeline from submission to final delivery.' },
  { icon: BarChart3, title: 'Impact Reporting', desc: 'Clear meal and kilogram summaries for every partner.' },
  { icon: Sparkles, title: 'Illustrative AI Insights', desc: 'Preview trend analytics and surplus patterns (demo).' },
];

export default function Home() {
  return (
    <>
      <Hero />
      <ImpactStats />

      {/* Donation Process Preview */}
      <SectionBackground variant="cream-warm" pattern="leaves" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7650]">
                The FoodLoop Flow
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
                Four structured steps from surplus to community meals
              </h2>
            </div>
            <Link to="/how-it-works">
              <Button variant="outline" size="sm" iconRight={ArrowRight}>
                See Full Workflow
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_PREVIEW.map((step) => (
              <div key={step.num} className="fl-card p-5">
                <span className="font-[Manrope] text-xs font-extrabold tracking-widest text-[#8ABF69]">
                  STEP {step.num}
                </span>
                <h3 className="mt-2.5 text-base font-bold text-[#103B2B]">{step.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5A675E]">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </SectionBackground>

      {/* Featured Platform Benefits */}
      <SectionBackground variant="ivory-soft" className="border-y border-[#E5EAE3] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7650]">
              Why FoodLoop
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
              Built for fast, accountable food redistribution
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-[#E5EAE3] bg-[#F4F6F1]/70 p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF2E8] text-[#164B35]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-[#103B2B]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5A675E]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </SectionBackground>

      {/* Donor & NGO Promotional Previews */}
      <SectionBackground variant="light-green" pattern="leaves" className="py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="fl-card flex flex-col justify-between p-7 sm:p-9">
            <div className="space-y-3">
              <span className="inline-flex rounded-full bg-[#EAF2E8] px-3 py-1 text-xs font-semibold text-[#164B35]">
                For Food Donors
              </span>
              <h3 className="text-2xl font-extrabold text-[#103B2B]">
                Turn Surplus Food Into Something Meaningful.
              </h3>
              <p className="text-sm leading-relaxed text-[#5A675E]">
                Ideal for restaurants, caterers, bakeries, and grocers looking to donate safe
                surplus effortlessly.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/for-donors">
                <Button iconRight={ArrowRight}>Learn More</Button>
              </Link>
              <Link to="/register?role=donor">
                <Button variant="outline">Start Donating</Button>
              </Link>
            </div>
          </div>

          <div className="fl-card flex flex-col justify-between bg-[#EAF2E8]/70 p-7 sm:p-9">
            <div className="space-y-3">
              <span className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#164B35] border border-[#d6e2d3]">
                For NGOs &amp; Shelters
              </span>
              <h3 className="text-2xl font-extrabold text-[#103B2B]">
                Find Food. Support Communities. Create Impact.
              </h3>
              <p className="text-sm leading-relaxed text-[#4E5C53]">
                Discover nearby surplus food on OpenStreetMap, claim batches, and manage pickups.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/for-ngos">
                <Button iconRight={ArrowRight}>Learn More</Button>
              </Link>
              <Link to="/register?role=ngo">
                <Button variant="outline">Join as an NGO</Button>
              </Link>
            </div>
          </div>
        </div>
      </SectionBackground>

      <CTASection />
    </>
  );
}
