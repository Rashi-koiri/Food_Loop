import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Check,
  Compass,
  Route,
  SearchCheck,
  Sparkles,
  Sprout,
} from 'lucide-react';
import Button from '../common/Button';

const FEATURES = [
  {
    icon: SearchCheck,
    title: 'Smart food discovery',
    description: 'Search and filter surplus listings by category, dietary preference, freshness window, and pickup availability.',
  },
  {
    icon: Compass,
    title: 'Location-based matching',
    description: 'Interactive OpenStreetMap view helps NGOs prioritize the closest donors to minimize transit time.',
  },
  {
    icon: Route,
    title: 'Donation tracking',
    description: 'Visual five-stage timeline tracks submission, NGO claim, scheduled pickup, collection, and final completion.',
  },
  {
    icon: Sparkles,
    title: 'AI-powered insights',
    description: 'Illustrative analytics dashboard previews surplus trend forecasting, category breakdowns, and efficiency tips.',
  },
  {
    icon: BarChart3,
    title: 'Transparent impact reporting',
    description: 'Clear summaries of estimated meals supported, food rescued in kilograms, and community outreach history.',
  },
];

export default function Features() {
  return (
    <>
      {/* Core Features Grid */}
      <section className="border-t border-[#E4E9E2] bg-white py-16 sm:py-22">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7650]">
              Built For Coordination
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-[#103B2B] sm:text-4xl">
              Everything teams need to rescue food reliably
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="fl-card fl-card-hover p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF2E8] text-[#164B35]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#202B25]">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5A675E]">{feat.description}</p>
                </div>
              );
            })}

            <div className="fl-gradient-hero flex flex-col justify-between rounded-2xl p-6 text-white shadow-md">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-[#8ABF69]">
                  <Sprout className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-white">Explore AI Insights Preview</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#dceadf]">
                  See how FoodLoop visualizes waste-reduction trends and actionable insights using
                  illustrative demo data.
                </p>
              </div>
              <Link to="/ai-insights" className="mt-6">
                <Button variant="accent" size="sm" iconRight={ArrowRight}>
                  View Demo Insights
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Separate Donor and NGO Sections */}
      <section className="bg-[#F7F5EC] py-16 sm:py-22">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          {/* For Donors */}
          <div
            id="for-donors"
            className="grid items-center gap-10 rounded-3xl border border-[#E4E9E2] bg-white p-6 sm:p-10 lg:grid-cols-2"
          >
            <div>
              <span className="inline-flex rounded-full bg-[#EAF2E8] px-3 py-1 text-xs font-semibold text-[#164B35]">
                For Food Donors
              </span>
              <h3 className="mt-4 text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
                Turn daily kitchen surplus into community meals
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5A675E] sm:text-base">
                Designed for restaurants, hotels, caterers, corporate cafeterias, and grocery
                stores looking for a safe, hassle-free way to redistribute edible surplus.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-[#202B25]">
                {[
                  'Fast multi-section donation form with photo preview',
                  'Track active pickups and NGO claim details',
                  'Weekly donation charts and impact history',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7650]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <Link to="/register">
                  <Button iconRight={ArrowRight}>Register as a Donor</Button>
                </Link>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl">
              <img
                src="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1000&q=80"
                alt="Prepared Indian meals ready to be safely packed for redistribution"
                className="h-72 w-full object-cover sm:h-80"
              />
            </div>
          </div>

          {/* For NGOs */}
          <div
            id="for-ngos"
            className="grid items-center gap-10 rounded-3xl border border-[#E4E9E2] bg-[#EAF2E8]/60 p-6 sm:p-10 lg:grid-cols-2"
          >
            <div className="order-2 overflow-hidden rounded-2xl lg:order-1">
              <img
                src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1000&q=80"
                alt="Community volunteers supporting food distribution"
                className="h-72 w-full object-cover sm:h-80"
              />
            </div>
            <div className="order-1 lg:order-2">
              <span className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#164B35] border border-[#d6e2d3]">
                For NGOs & Shelters
              </span>
              <h3 className="mt-4 text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
                Discover reliable nearby food before it expires
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#4E5C53] sm:text-base">
                Give your volunteer teams a clear view of what is available right now, how far it
                is, and when it must be collected — all in one streamlined portal.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-[#202B25]">
                {[
                  'Live interactive map with sample surplus markers',
                  'Filter by category, distance, and Veg / Non-Veg',
                  'One-click demo claim workflow and pickup timeline',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7650]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <Link to="/ngo/discover">
                  <Button variant="primary" iconRight={ArrowRight}>
                    Explore Nearby Food
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
