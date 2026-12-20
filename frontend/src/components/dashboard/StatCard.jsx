import { TrendingUp } from 'lucide-react';

export default function StatCard({
  label,
  value,
  subtext,
  trend,
  icon: Icon,
  accent = false,
}) {
  return (
    <div
      className={`rounded-2xl border p-5 transition-all ${
        accent
          ? 'border-[#164B35] bg-[#164B35] text-white shadow-md'
          : 'border-[#E4E9E2] bg-white shadow-[0_2px_12px_-2px_rgba(22,75,53,0.05)] hover:border-[#cdd8ca]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-xs font-medium ${accent ? 'text-[#cfe3d4]' : 'text-[#78847B]'}`}>
            {label}
          </p>
          <p
            className={`mt-2 font-[Manrope] text-2xl font-extrabold tracking-tight ${
              accent ? 'text-white' : 'text-[#103B2B]'
            }`}
          >
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              accent ? 'bg-white/15 text-[#8ABF69]' : 'bg-[#EAF2E8] text-[#164B35]'
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      {(subtext || trend) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {trend && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                accent ? 'bg-white/15 text-[#8ABF69]' : 'bg-[#EAF2E8] text-[#2E7650]'
              }`}
            >
              <TrendingUp className="h-3 w-3" />
              {trend}
            </span>
          )}
          {subtext && (
            <span className={accent ? 'text-[#cfe3d4]' : 'text-[#78847B]'}>{subtext}</span>
          )}
        </div>
      )}
    </div>
  );
}
