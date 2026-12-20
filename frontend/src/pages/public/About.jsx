import { Link } from 'react-router-dom';
import { ArrowRight, Compass, HeartHandshake, Leaf, ShieldCheck, Users } from 'lucide-react';
import Button from '../../components/common/Button';
import SmartImage from '../../components/common/SmartImage';
import SectionBackground from '../../components/backgrounds/SectionBackground';
import { FOODLOOP_IMAGES } from '../../assets/images';

const VALUES = [
  {
    icon: Leaf,
    title: 'Sustainability First',
    desc: 'Reducing avoidable food waste by making surplus sharing effortless for every kitchen.',
  },
  {
    icon: ShieldCheck,
    title: 'Safety & Dignity',
    desc: 'Clear freshness windows, storage notes, and respectful handoffs at every step.',
  },
  {
    icon: HeartHandshake,
    title: 'Community Trust',
    desc: 'Structured verification and transparent tracking between donors and NGO partners.',
  },
  {
    icon: Compass,
    title: 'Hyper-Local Coordination',
    desc: 'Matching nearby surplus with local shelters to keep transit times short and food fresh.',
  },
];

const TEAM_PLACEHOLDERS = [
  { role: 'Frontend & UI/UX Architecture', label: 'Product Engineering Team (Placeholder)' },
  { role: 'Backend & Database Systems', label: 'API & Data Engineering Team (Placeholder)' },
  { role: 'Data & Insights Modeling', label: 'Analytics & ML Team (Placeholder)' },
];

export default function About() {
  return (
    <div className="bg-[#F7F5EC]">
      {/* Editorial Header */}
      <SectionBackground variant="ivory-soft" pattern="leaves" className="border-b border-[#E5EAE3] py-14 sm:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex rounded-full bg-[#EAF2E8] px-3.5 py-1 text-xs font-semibold text-[#164B35]">
              Building a Better Food Future · About FoodLoop
            </span>
            <h1 className="text-3xl font-extrabold text-[#103B2B] sm:text-5xl">
              Give Food a Second Life.
            </h1>
            <p className="text-base leading-relaxed text-[#4E5C53]">
              FoodLoop is an intelligent surplus food redistribution platform designed to bridge the
              gap between kitchens with edible surplus and trusted NGOs serving local communities.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-[#E5EAE3] bg-white p-2 shadow-md">
              <SmartImage
                src={FOODLOOP_IMAGES.sustainableHarvestLandscape}
                alt="Sustainable agricultural landscape representing food stewardship"
                lazy={false}
                className="h-60 w-full rounded-2xl sm:h-64"
              />
            </div>
          </div>
        </div>
      </SectionBackground>

      {/* Mission, Vision, Problem & Solution */}
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="fl-card p-6 sm:p-8 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2E7650]">Our Mission</p>
              <h2 className="text-xl font-extrabold text-[#103B2B]">
                Make surplus food redistribution fast, safe, and transparent
              </h2>
              <p className="text-sm leading-relaxed text-[#5A675E]">
                We aim to empower food businesses and community kitchens with structured digital tools
                so wholesome surplus reaches people who need it rather than ending up in landfills.
              </p>
            </div>

            <div className="fl-card p-6 sm:p-8 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2E7650]">Our Vision</p>
              <h2 className="text-xl font-extrabold text-[#103B2B]">
                Cities where zero edible surplus goes unclaimed
              </h2>
              <p className="text-sm leading-relaxed text-[#5A675E]">
                A connected neighborhood network where donors, NGOs, and volunteers coordinate
                seamlessly with real-time visibility and clear accountability.
              </p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-[#E5EAE3] bg-[#F4F6F1] p-6 sm:p-8 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#78847B]">
                The Problem We Address
              </p>
              <h3 className="text-lg font-bold text-[#103B2B]">
                Coordination gaps cause edible food to spoil
              </h3>
              <p className="text-sm leading-relaxed text-[#4E5C53]">
                Restaurants, banquets, and grocers often have safe surplus at the end of service,
                while nearby shelters lack timely visibility into what is available, where it is,
                and when it must be collected.
              </p>
            </div>

            <div className="rounded-3xl border border-[#d6e2d3] bg-[#EAF2E8]/70 p-6 sm:p-8 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#164B35]">
                Our Solution
              </p>
              <h3 className="text-lg font-bold text-[#103B2B]">
                Dedicated portals for Donors, NGOs, and Operations
              </h3>
              <p className="text-sm leading-relaxed text-[#4E5C53]">
                FoodLoop combines rapid surplus listing, OpenStreetMap discovery, one-click NGO
                claiming, 5-stage pickup tracking, and illustrative waste analytics in one cohesive
                platform.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Values */}
      <section className="border-y border-[#E5EAE3] bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold text-[#103B2B] sm:text-3xl">Platform Values</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((val) => {
              const Icon = val.icon;
              return (
                <div key={val.title} className="rounded-2xl border border-[#E5EAE3] bg-[#F7F5EC]/60 p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF2E8] text-[#164B35]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-[#103B2B]">{val.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5A675E]">{val.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Team Section (Neutral Placeholders) */}
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7650]">
              Project Team · Placeholders
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-[#103B2B]">
              Multidisciplinary Development Tracks
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {TEAM_PLACEHOLDERS.map((member) => (
              <div key={member.role} className="fl-card p-6 flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EAF2E8] text-[#164B35]">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#103B2B]">{member.role}</h3>
                  <p className="mt-1 text-xs text-[#78847B]">{member.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <Link to="/contact">
              <Button iconRight={ArrowRight}>Get in Touch</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
