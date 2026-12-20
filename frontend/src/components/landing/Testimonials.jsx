import { Quote } from 'lucide-react';
import { TESTIMONIALS } from '../../data/mockAnalytics';

export default function Testimonials() {
  return (
    <section className="border-t border-[#E4E9E2] bg-white py-16 sm:py-22">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7650]">
            Community Voices · Sample Content
          </p>
          <h2 className="mt-2 text-3xl font-extrabold text-[#103B2B] sm:text-4xl">
            Trusted workflows for donors and NGOs
          </h2>
          <p className="mt-2 text-xs text-[#78847B]">
            The quotes below are illustrative sample testimonials created for this frontend demo.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((item) => (
            <figure
              key={item.id}
              className="fl-card flex flex-col justify-between p-6 bg-[#F7F5EC]/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Quote className="h-6 w-6 text-[#8ABF69]" />
                  <span className="rounded-full bg-[#EAF2E8] px-2.5 py-0.5 text-[10px] font-semibold text-[#164B35]">
                    {item.badge}
                  </span>
                </div>
                <blockquote className="mt-4 text-sm leading-relaxed text-[#202B25]">
                  “{item.quote}”
                </blockquote>
              </div>
              <figcaption className="mt-6 border-t border-[#E4E9E2] pt-4">
                <p className="text-sm font-bold text-[#103B2B]">{item.author}</p>
                <p className="text-xs text-[#78847B]">{item.role}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
