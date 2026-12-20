import { ClipboardCheck, HandHeart, MapPinned, PackagePlus } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    icon: PackagePlus,
    title: 'Donate surplus food',
    description:
      'Restaurants, caterers, and households list surplus items with quantity, best-before window, and pickup instructions in minutes.',
  },
  {
    number: '02',
    icon: MapPinned,
    title: 'Discover nearby donations',
    description:
      'Verified NGOs browse live surplus availability on an interactive neighborhood map filtered by distance, category, and dietary type.',
  },
  {
    number: '03',
    icon: HandHeart,
    title: 'NGOs claim available food',
    description:
      'Partners claim suitable food batches instantly, reserve a pickup slot, and coordinate directly with the donor contact person.',
  },
  {
    number: '04',
    icon: ClipboardCheck,
    title: 'Track successful redistribution',
    description:
      'Follow every donation through pickup and delivery confirmation with transparent meal estimates and impact records.',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-[#F7F5EC] py-16 sm:py-22">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7650]">
            Simple 4-Step Flow
          </p>
          <h2 className="mt-2 text-3xl font-extrabold text-[#103B2B] sm:text-4xl">
            How FoodLoop Works
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5A675E] sm:text-base">
            From surplus kitchen trays to nourished communities — every handoff is structured,
            fast, and accountable.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.number} className="fl-card fl-card-hover relative p-6">
                <span className="font-[Manrope] text-xs font-extrabold tracking-widest text-[#8ABF69]">
                  STEP {step.number}
                </span>
                <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#164B35] text-white">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-base font-bold text-[#202B25]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5A675E]">{step.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
