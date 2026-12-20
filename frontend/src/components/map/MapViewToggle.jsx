import { Columns2, List, Map as MapIcon } from 'lucide-react';

const MODES = [
  { id: 'split', label: 'Split View', icon: Columns2 },
  { id: 'map', label: 'Map Only', icon: MapIcon },
  { id: 'list', label: 'List Only', icon: List },
];

export default function MapViewToggle({ value = 'split', onChange }) {
  return (
    <div className="inline-flex rounded-xl border border-[#E5EAE3] bg-white p-1 shadow-xs">
      {MODES.map((m) => {
        const Icon = m.icon;
        const active = value === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange?.(m.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              active
                ? 'bg-[#164B35] text-white'
                : 'text-[#5A675E] hover:bg-[#EAF2E8] hover:text-[#164B35]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}
