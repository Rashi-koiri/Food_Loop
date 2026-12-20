export default function MapLegend({ showNgos = true, showRoute = false }) {
  const items = [
    { badge: 'F', bg: 'bg-[#164B35]', text: 'text-white', label: 'Available Food' },
    { badge: 'F', bg: 'bg-[#D97706]', text: 'text-white', label: 'Claimed / Scheduled' },
    ...(showNgos
      ? [{ badge: 'N', bg: 'bg-[#2E7650]', text: 'text-[#8ABF69]', label: 'NGO Partner (Sample)' }]
      : []),
    ...(showRoute
      ? [
          { badge: 'P', bg: 'bg-[#164B35] ring-2 ring-[#8ABF69]', text: 'text-white', label: 'Pickup Point' },
          { badge: '★', bg: 'bg-[#2E7650]', text: 'text-[#FAF9F3]', label: 'Destination' },
        ]
      : []),
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[#E5EAE3] bg-white/90 px-3.5 py-2 text-xs text-[#202B25] backdrop-blur-sm">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold ${item.bg} ${item.text}`}
          >
            {item.badge}
          </span>
          <span className="font-medium">{item.label}</span>
        </span>
      ))}
    </div>
  );
}
