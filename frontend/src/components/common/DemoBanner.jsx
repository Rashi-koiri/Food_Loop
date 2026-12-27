import { Info } from 'lucide-react';
import { USE_MOCK_API } from '../../services/api';

export default function DemoBanner({ message, compact = false }) {
  if (!USE_MOCK_API) return null;

  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl border border-[#d6e2d3] bg-[#EAF2E8]/80 text-[#164B35] ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-xs sm:text-sm'
      }`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7650]" />
      <p className="leading-relaxed">
        <span className="font-semibold">Demo Mode: </span>
        {message ||
          'Displayed metrics, listings, and actions use illustrative sample data stored locally in your browser. Backend API integration is ready via VITE_API_BASE_URL.'}
      </p>
    </div>
  );
}
