import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, HeartHandshake, Leaf, MapPin } from 'lucide-react';
import Button from '../common/Button';
import SmartImage from '../common/SmartImage';
import AmbientGlow from '../backgrounds/AmbientGlow';
import BotanicalPattern from '../backgrounds/BotanicalPattern';
import OrganicShapes from '../backgrounds/OrganicShapes';
import { FOODLOOP_IMAGES } from '../../assets/images';

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-[#103B2B] text-white -mt-[100px] sm:-mt-[108px] pt-[132px] sm:pt-[150px]">
      {/* Full-width Cinematic Background Photograph */}
      <img
        src={FOODLOOP_IMAGES.heroSurplusCrates}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Rich Forest-Green Atmospheric Overlay for Crisp Text Contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(105deg, rgba(16, 59, 43, 0.92) 0%, rgba(22, 75, 53, 0.78) 52%, rgba(16, 59, 43, 0.48) 100%)',
        }}
      />
      <AmbientGlow variant="forest" />
      <BotanicalPattern variant="leaves" tone="light" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Asymmetrical Editorial Copy */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#EAF2E8] backdrop-blur-md">
              <Leaf className="h-3.5 w-3.5 text-[#8ABF69]" />
              <span>Food × Nature × Community × Technology</span>
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              Good Food Deserves a{' '}
              <span className="text-[#8ABF69]">Second Chance.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#e3eee5] sm:text-lg">
              Connecting surplus food donors with trusted NGOs to reduce food waste and feed
              communities.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link to="/donor/add-donation">
                <Button variant="accent" size="lg" iconRight={ArrowRight}>
                  Donate Food
                </Button>
              </Link>
              <Link to="/ngo/discover">
                <Button
                  variant="outline"
                  size="lg"
                  icon={MapPin}
                  className="border-white/30 bg-white/12 text-white backdrop-blur-sm hover:bg-white/20 hover:border-white/50"
                >
                  Discover Food
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-[#d7e6da]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#8ABF69]" />
                Hyper-local NGO matching
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#8ABF69]" />
                End-to-end pickup tracking
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#8ABF69]" />
                Transparent impact reporting
              </span>
            </div>
          </div>

          {/* Layered Editorial Image Composition */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div className="overflow-hidden rounded-3xl border border-white/25 bg-white/10 p-2 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] backdrop-blur-md">
                <SmartImage
                  src={FOODLOOP_IMAGES.ngoVolunteersSorting}
                  alt="Community volunteers sorting fresh surplus produce crates"
                  lazy={false}
                  className="h-[290px] w-full rounded-2xl sm:h-[340px]"
                />
              </div>

              {/* Overlapping Metric Card */}
              <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-6 sm:-left-6 sm:w-72 rounded-2xl border border-white/70 bg-[#FAF9F3]/95 p-4 shadow-xl backdrop-blur-md">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2E8] text-[#164B35]">
                    <HeartHandshake className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#78847B]">
                      Sample Redistribution
                    </p>
                    <p className="text-sm font-bold text-[#202B25]">
                      70 meals matched in Indiranagar
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#2E7650]">
                      Pickup ETA · 25 mins (Demo)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Organic Wave Transition */}
      <div className="relative z-10">
        <OrganicShapes fill="#FFFFFF" />
      </div>
    </section>
  );
}
