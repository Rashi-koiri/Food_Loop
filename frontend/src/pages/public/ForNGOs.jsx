import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Compass,
  FileBarChart2,
  MapPin,
  Route,
  Truck,
} from 'lucide-react';
import Button from '../../components/common/Button';
import SmartImage from '../../components/common/SmartImage';
import SectionBackground from '../../components/backgrounds/SectionBackground';
import { FOODLOOP_IMAGES } from '../../assets/images';

const NGO_CAPABILITIES = [
  {
    icon: Compass,
    title: 'Discover nearby food donations',
    desc: 'Browse an interactive OpenStreetMap view filtered by distance, food category, dietary preference, and pickup deadline.',
  },
  {
    icon: ClipboardList,
    title: 'Claim donations & manage requests',
    desc: 'Reserve suitable food batches in one click and track pending, approved, or completed requests.',
  },
  {
    icon: Truck,
    title: 'Coordinate active pickups',
    desc: 'View donor contact numbers, pickup addresses, and scheduled windows in a clear dispatch queue.',
  },
  {
    icon: Route,
    title: 'Track redistribution end-to-end',
    desc: 'Update collection and delivery milestones on a visual 5-stage progress timeline.',
  },
  {
    icon: FileBarChart2,
    title: 'Generate impact reports',
    desc: 'Review meals supported, kilograms redistributed, and print-ready summary reports (demo data).',
  },
];

const FAQS = [
  {
    q: 'How does an NGO join FoodLoop?',
    a: 'Select "NGO / Shelter" on the registration page, enter your organization name and optional registration number, and access the NGO portal.',
  },
  {
    q: 'Can we filter food by vegetarian or urgency?',
    a: 'Yes. The Food Discovery page lets NGOs filter by distance, category, Veg/Non-Veg, pickup deadline, and availability.',
  },
  {
    q: 'Does FoodLoop require paid map API keys?',
    a: 'No. Our interactive discovery map uses React Leaflet and OpenStreetMap.',
  },
];

export default function ForNGOs() {
  return (
    <div className="bg-[#F7F5EC]">
      {/* NGO Hero */}
      <SectionBackground variant="light-green" pattern="nodes" className="border-b border-[#E5EAE3] py-16 sm:py-22">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="order-2 lg:order-1 lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-white/70 bg-white p-2 shadow-xl">
              <SmartImage
                src={FOODLOOP_IMAGES.ngoVolunteersSorting}
                alt="Community volunteers sorting and packing food donations together"
                lazy={false}
                className="h-72 w-full rounded-2xl sm:h-80"
              />
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-[#164B35] border border-[#d6e2d3]">
              <MapPin className="h-3.5 w-3.5 text-[#2E7650]" />
              Together We Feed Communities · For NGOs
            </span>
            <h1 className="text-3xl font-extrabold leading-tight text-[#103B2B] sm:text-5xl">
              Find Food. Support Communities. Create Impact.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#4E5C53] sm:text-base">
              Give your volunteer network real-time visibility into nearby surplus food, structured
              pickup windows, and transparent redistribution reporting.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/register?role=ngo">
                <Button size="lg" iconRight={ArrowRight}>
                  Join as an NGO
                </Button>
              </Link>
              <Link to="/discover">
                <Button variant="outline" size="lg">
                  Preview Discovery Map
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </SectionBackground>

      {/* Benefits & Capabilities */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7650]">
              Built For NGO Operations
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
              Everything your dispatch team needs in one portal
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {NGO_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div key={cap.title} className="fl-card p-6 space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF2E8] text-[#164B35]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#103B2B]">{cap.title}</h3>
                  <p className="text-sm leading-relaxed text-[#5A675E]">{cap.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ & CTA */}
      <section className="border-t border-[#E5EAE3] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-4">
            <h2 className="text-center text-2xl font-extrabold text-[#103B2B]">
              NGO Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {FAQS.map((faq) => (
                <div key={faq.q} className="rounded-2xl border border-[#E5EAE3] bg-[#F4F6F1]/70 p-5">
                  <p className="flex items-center gap-2 text-sm font-bold text-[#103B2B]">
                    <CheckCircle2 className="h-4 w-4 text-[#2E7650]" /> {faq.q}
                  </p>
                  <p className="mt-1.5 pl-6 text-xs leading-relaxed text-[#5A675E]">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="fl-gradient-hero rounded-3xl p-8 text-center text-white sm:p-10">
            <h3 className="text-2xl font-extrabold text-white">Partner with FoodLoop today</h3>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[#dceadf]">
              Register your NGO to explore live demo donations, claim batches, and coordinate
              pickups seamlessly.
            </p>
            <div className="mt-6">
              <Link to="/register?role=ngo">
                <Button variant="accent" size="lg" iconRight={ArrowRight}>
                  Join as an NGO
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
