import { Link } from 'react-router-dom';

export default function Logo({ light = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div
        className={`${iconSize} flex items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${
          light ? 'bg-white/15 border border-white/20' : 'bg-[#164B35]'
        }`}
      >
        <svg viewBox="0 0 36 36" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M18 6C11.37 6 6 11.37 6 18c0 4.08 2.04 7.69 5.15 9.86"
            stroke="#8ABF69"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M18 30c6.63 0 12-5.37 12-12 0-4.08-2.04-7.69-5.15-9.86"
            stroke={light ? '#F7F5EC' : '#EAF2E8'}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M18 11c-3.2 2.4-4.5 5.4-4.5 7.5a4.5 4.5 0 0 0 9 0C22.5 16.4 21.2 13.4 18 11Z"
            fill="#8ABF69"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`${textSize} font-bold tracking-tight font-[Manrope] ${
            light ? 'text-white' : 'text-[#164B35]'
          }`}
        >
          Food<span className={light ? 'text-[#8ABF69]' : 'text-[#2E7650]'}>Loop</span>
        </span>
      </div>
    </Link>
  );
}
