import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  HandHeart,
  PackagePlus,
  Route,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import Button from '../../components/common/Button';
import SmartImage from '../../components/common/SmartImage';
import NatureBackground from '../../components/backgrounds/NatureBackground';
import SectionBackground from '../../components/backgrounds/SectionBackground';
import { FOODLOOP_IMAGES } from '../../assets/images';

const WORKFLOW_STAGES = [
  {
    step: '01',
    icon: PackagePlus,
    title: 'Donors contribute surplus food',
    summary:
      'Restaurants, caterers, bakeries, grocery stores, and community kitchens list edible surplus in minutes.',
    details: [
      'Specify food category, quantity, and vegetarian or non-vegetarian preference.',
      'Record preparation date, best-before window, storage condition, and allergens.',
      'Add pickup address, contact person, and upload a quick photo preview.',
    ],
  },
  {
    step: '02',
    icon: Compass,
    title: 'NGOs discover available food nearby',
    summary:
      'Verified NGO coordinators browse live surplus availability tailored to their neighborhood.',
    details: [
      'Filter listings by distance, food category, dietary type, and pickup deadline.',
      'Inspect surplus locations visually on an interactive OpenStreetMap view.',
      'Review handling instructions and container requirements before claiming.',
    ],
  },
  {
    step: '03',
    icon: HandHeart,
    title: 'Donation claiming process',
    summary:
      'An NGO claims an available batch, locking it from duplicate requests and notifying the donor.',
    details: [
      'One-click claim reserves the food batch and assigns a pickup window.',
      'Both donor and NGO receive clear contact details for smooth coordination.',
      'Requests remain visible in the NGO Requests portal with clear status badges.',
    ],
  },
  {
    step: '04',
    icon: Truck,
    title: 'Pickup & collection',
    summary:
      'Volunteers or dispatch vans arrive within the agreed window using food-safe containers.',
    details: [
      'Donor hands over packed surplus at the designated service gate or counter.',
      'NGO confirms collection inside Active Pickups to update the live status.',
    ],
  },
  {
    step: '05',
    icon: Route,
    title: 'Donation tracking & completion',
    summary:
      'Every handoff follows a transparent 5-stage timeline from submission to community delivery.',
    details: [
      'Stages: Submitted → NGO Claimed → Pickup Scheduled → Food Collected → Completed.',
      'Completed redistributions feed into donor and NGO impact reports.',
    ],
  },
];

export default function HowItWorks() {
  return (
    <div className="bg-[#F7F5EC]">
      {/* Centered Editorial Header */}
      <SectionBackground variant="ivory-soft" pattern="leaves" className="border-b border-[#E5EAE3] py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex rounded-full bg-[#EAF2E8] px-3.5 py-1 text-xs font-semibold text-[#164B35]">
            The Journey of Surplus Food
          </span>
          <h1 className="mt-4 text-3xl font-extrabold text-[#103B2B] sm:text-5xl">
            How FoodLoop Works
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#5A675E] sm:text-base">
            From surplus kitchen trays to nourished communities — explore how FoodLoop connects
            listing, discovery, claiming, pickup, and transparent tracking.
          </p>
          <div className="mt-7 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#d6e2d3] bg-white/80 px-5 py-2 text-xs font-bold tracking-wider text-[#164B35] backdrop-blur-sm">
            <span>DONATE</span>
            <span className="text-[#8ABF69]">→</span>
            <span>DISCOVER</span>
            <span className="text-[#8ABF69]">→</span>
            <span>COLLECT</span>
            <span className="text-[#8ABF69]">→</span>
            <span>REDISTRIBUTE</span>
          </div>

          {/* Visual Storytelling Strip */}
          <div className="mt-10 grid gap-4 sm:grid-cols-3 text-left">
            {[
              {
                img: FOODLOOP_IMAGES.donorPreparedMeals,
                label: '01 · Prepare & List',
                caption: 'Kitchens pack surplus meals safely',
              },
              {
                img: FOODLOOP_IMAGES.ngoVolunteersSorting,
                label: '02 · Claim & Collect',
                caption: 'Volunteers coordinate local pickup',
              },
              {
                img: FOODLOOP_IMAGES.sustainableHarvestLandscape,
                label: '03 · Sustain & Track',
                caption: 'Less waste, more community nourishment',
              },
            ].map((card) => (
              <div key={card.label} className="overflow-hidden rounded-2xl border border-[#E5EAE3] bg-white p-2 shadow-sm">
                <SmartImage
                  src={card.img}
                  alt={card.caption}
                  className="h-36 w-full rounded-xl"
                />
                <div className="px-2 py-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#2E7650]">{card.label}</p>
                  <p className="text-xs font-medium text-[#202B25]">{card.caption}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </SectionBackground>

      {/* Visual Step-by-Step Timeline with Connecting Arcs */}
      <NatureBackground variant="cream-warm" pattern="none" showArcs className="py-14 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-6">
            {WORKFLOW_STAGES.map((stage) => {
              const Icon = stage.icon;
              return (
                <div
                  key={stage.step}
                  className="fl-glass-card grid gap-6 rounded-2xl p-6 sm:grid-cols-12 sm:p-8 items-start"
                >
                  <div className="flex items-center gap-4 sm:col-span-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#164B35] text-white shadow-sm">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <span className="font-[Manrope] text-xs font-extrabold tracking-widest text-[#2E7650]">
                        STEP {stage.step}
                      </span>
                      <h2 className="mt-0.5 text-lg font-bold text-[#103B2B]">{stage.title}</h2>
                    </div>
                  </div>

                  <div className="sm:col-span-8 space-y-3">
                    <p className="text-sm leading-relaxed text-[#4E5C53]">{stage.summary}</p>
                    <ul className="space-y-2">
                      {stage.details.map((line) => (
                        <li key={line} className="flex items-start gap-2 text-xs text-[#202B25]">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7650]" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </NatureBackground>

      {/* Food Safety & Responsible Redistribution */}
      <section className="border-t border-[#E5EAE3] bg-[#EAF2E8]/60 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#164B35] border border-[#d6e2d3]">
                <ShieldAlert className="h-3.5 w-3.5 text-[#2E7650]" />
                Food Safety &amp; Responsibility
              </div>
              <h2 className="text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
                Built around safe handling and clear freshness windows
              </h2>
              <p className="text-sm leading-relaxed text-[#4E5C53]">
                Responsible redistribution starts with transparent metadata. Donors capture
                preparation dates, best-before deadlines, storage temperatures, and allergen notes
                so NGO teams only claim food they can safely distribute in time.
              </p>
              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#E5EAE3] bg-white p-4">
                  <ClipboardCheck className="h-5 w-5 text-[#164B35]" />
                  <p className="mt-2 text-sm font-bold text-[#103B2B]">Mandatory Freshness Info</p>
                  <p className="mt-1 text-xs text-[#5A675E]">
                    Every listing includes preparation &amp; best-before timestamps.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5EAE3] bg-white p-4">
                  <ShieldAlert className="h-5 w-5 text-[#164B35]" />
                  <p className="mt-2 text-sm font-bold text-[#103B2B]">Verified NGO Network</p>
                  <p className="mt-1 text-xs text-[#5A675E]">
                    Admin verification workflow reviews NGO registrations before dispatch.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <SmartImage
                src={FOODLOOP_IMAGES.ngoVolunteersSorting}
                alt="Volunteers organizing sealed food containers safely"
                className="h-80 w-full rounded-3xl border border-[#E5EAE3] shadow-md"
              />
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            <Link to="/for-donors">
              <Button size="lg" iconRight={ArrowRight}>
                Explore For Donors
              </Button>
            </Link>
            <Link to="/for-ngos">
              <Button variant="outline" size="lg" iconRight={ArrowRight}>
                Explore For NGOs
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
