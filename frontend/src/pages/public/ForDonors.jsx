import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, CheckCircle2, Clock, PackagePlus, Utensils } from 'lucide-react';
import Button from '../../components/common/Button';
import SmartImage from '../../components/common/SmartImage';
import NatureBackground from '../../components/backgrounds/NatureBackground';
import SectionBackground from '../../components/backgrounds/SectionBackground';
import OrganicShapes from '../../components/backgrounds/OrganicShapes';
import { FOODLOOP_IMAGES } from '../../assets/images';

const FOOD_TYPES = [
  { title: 'Cooked Meals', desc: 'Surplus buffet trays, rice, curries, chapatis, and catering dishes packed hygienically.' },
  { title: 'Bakery & Bread', desc: 'End-of-day loaves, buns, pav, and baked goods sealed in clean packaging.' },
  { title: 'Fresh Produce', desc: 'Wholesome fruits, vegetables, and greens from markets and organic grocers.' },
  { title: 'Packaged & Dry Rations', desc: 'Unopened biscuits, grains, pulses, and shelf-stable pantry items.' },
];

const FAQS = [
  {
    q: 'Who can register as a Food Donor?',
    a: 'Restaurants, hotels, banquet halls, corporate cafeterias, bakeries, grocery stores, and community event organizers.',
  },
  {
    q: 'How quickly can surplus food be listed?',
    a: 'Our guided 5-step donation form takes under two minutes, with saved default pickup address and contact details.',
  },
  {
    q: 'Can I track who claimed my donation?',
    a: 'Yes. Your Donor Dashboard and Tracking view display the claiming NGO, scheduled pickup window, and completion status.',
  },
];

export default function ForDonors() {
  return (
    <div className="bg-[#F7F5EC]">
      {/* Donor Hero */}
      <NatureBackground
        variant="hero-forest"
        pattern="leaves"
        className="-mt-[100px] sm:-mt-[108px] pt-[128px] sm:pt-[144px]"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 sm:px-6 sm:pb-20 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#8ABF69]">
              Every Surplus Has a Purpose · For Food Donors
            </span>
            <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-5xl">
              Turn Surplus Food Into Something Meaningful.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#dceadf] sm:text-base">
              Stop good food from going to waste at the end of service. List surplus items in
              minutes and connect with nearby NGOs ready to collect and distribute them.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/register?role=donor">
                <Button variant="accent" size="lg" iconRight={ArrowRight}>
                  Start Donating
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20"
                >
                  Donor Sign In
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-white/25 bg-white/10 p-2 shadow-2xl backdrop-blur-sm">
              <SmartImage
                src={FOODLOOP_IMAGES.donorPreparedMeals}
                alt="Freshly prepared meals packed in stainless and eco-friendly containers"
                lazy={false}
                className="h-72 w-full rounded-2xl sm:h-80"
              />
            </div>
          </div>
        </div>
        <OrganicShapes fill="#F7F5EC" />
      </NatureBackground>

      {/* Why Become a Donor + Management Benefits */}
      <SectionBackground variant="cream-warm" pattern="leaves" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7650]">
              Why Partner With FoodLoop
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
              Simple workflows built for busy kitchen teams
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Clock,
                title: 'Fast Surplus Listing',
                desc: 'Publish food availability in under two minutes with pre-filled kitchen pickup details and photo previews.',
              },
              {
                icon: PackagePlus,
                title: 'Centralized Donation Management',
                desc: 'View active, claimed, scheduled, and completed listings from a single clean donor workspace.',
              },
              {
                icon: BarChart3,
                title: 'Clear Impact Contribution',
                desc: 'Track estimated meals supported and kilograms rescued across weekly charts (demo analytics).',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="fl-card p-6 space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF2E8] text-[#164B35]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#103B2B]">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-[#5A675E]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </SectionBackground>

      {/* Types of Food & How Donation Works */}
      <section className="border-y border-[#E5EAE3] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-5">
              <h2 className="text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
                Types of food you can donate
              </h2>
              <p className="text-sm text-[#5A675E]">
                FoodLoop supports a wide range of wholesome, unspoiled surplus items with clear
                dietary and storage labels.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                {FOOD_TYPES.map((type) => (
                  <div key={type.title} className="rounded-2xl border border-[#E5EAE3] bg-[#F4F6F1]/70 p-4">
                    <Utensils className="h-4 w-4 text-[#2E7650]" />
                    <h3 className="mt-2 text-sm font-bold text-[#103B2B]">{type.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5A675E]">{type.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <h2 className="text-2xl font-extrabold text-[#103B2B] sm:text-3xl">
                How food donation works
              </h2>
              <ol className="space-y-4">
                {[
                  'Create a Donor account and save your default kitchen pickup address.',
                  'List surplus items with quantity, best-before window, and storage notes.',
                  'A nearby verified NGO claims the batch and schedules pickup.',
                  'Hand off the packed food and track completion on your timeline.',
                ].map((step, idx) => (
                  <li key={step} className="flex items-start gap-3.5 rounded-2xl border border-[#E5EAE3] bg-[#F7F5EC]/60 p-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#164B35] text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <p className="text-sm text-[#202B25]">{step}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + Final Donor CTA */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-4">
            <h2 className="text-center text-2xl font-extrabold text-[#103B2B]">
              Donor Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {FAQS.map((faq) => (
                <div key={faq.q} className="fl-card p-5">
                  <p className="flex items-center gap-2 text-sm font-bold text-[#103B2B]">
                    <CheckCircle2 className="h-4 w-4 text-[#2E7650]" /> {faq.q}
                  </p>
                  <p className="mt-1.5 pl-6 text-xs leading-relaxed text-[#5A675E]">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="fl-card bg-[#EAF2E8] p-8 text-center">
            <h3 className="text-2xl font-extrabold text-[#103B2B]">Ready to share your surplus?</h3>
            <p className="mt-2 text-sm text-[#4E5C53]">
              Register as a Food Donor in under a minute and explore the donor workspace.
            </p>
            <div className="mt-6">
              <Link to="/register?role=donor">
                <Button size="lg" iconRight={ArrowRight}>
                  Start Donating
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
