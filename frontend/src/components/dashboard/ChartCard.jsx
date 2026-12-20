export default function ChartCard({ title, subtitle, badge, children, className = '' }) {
  return (
    <div className={`fl-card flex flex-col p-5 sm:p-6 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#103B2B]">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-[#78847B]">{subtitle}</p>}
        </div>
        {badge && (
          <span className="rounded-full border border-[#d6e2d3] bg-[#EAF2E8] px-2.5 py-0.5 text-[11px] font-semibold text-[#164B35]">
            {badge}
          </span>
        )}
      </div>
      <div className="w-full flex-1">{children}</div>
    </div>
  );
}
