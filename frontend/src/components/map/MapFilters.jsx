import { RotateCcw } from 'lucide-react';
import { FOOD_CATEGORIES } from '../../data/mockDonations';

const RADIUS_OPTIONS = [
  { value: '', label: 'Any Radius' },
  { value: '2', label: 'Within 2 km' },
  { value: '5', label: 'Within 5 km' },
  { value: '10', label: 'Within 10 km' },
  { value: '20', label: 'Within 20 km' },
  { value: '50', label: 'Within 50 km' },
];

export default function MapFilters({ filters, onChange, onReset }) {
  const update = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <div className="fl-card p-3.5 sm:p-4 space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <select
          aria-label="Food category"
          value={filters.category}
          onChange={(e) => update('category', e.target.value)}
          className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2 text-xs font-medium text-[#202B25] focus:border-[#164B35] focus:outline-none"
        >
          <option value="all">All Categories</option>
          {FOOD_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          aria-label="Distance radius"
          value={filters.maxDistance}
          onChange={(e) => update('maxDistance', e.target.value)}
          className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2 text-xs font-medium text-[#202B25] focus:border-[#164B35] focus:outline-none"
        >
          {RADIUS_OPTIONS.map((r) => (
            <option key={r.label} value={r.value}>{r.label}</option>
          ))}
        </select>

        <select
          aria-label="Minimum quantity"
          value={filters.minQuantity || ''}
          onChange={(e) => update('minQuantity', e.target.value)}
          className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2 text-xs font-medium text-[#202B25] focus:border-[#164B35] focus:outline-none"
        >
          <option value="">Any Quantity</option>
          <option value="10">10+ units</option>
          <option value="25">25+ units</option>
          <option value="50">50+ units</option>
        </select>

        <select
          aria-label="Pickup deadline"
          value={filters.deadlineHours || ''}
          onChange={(e) => update('deadlineHours', e.target.value)}
          className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2 text-xs font-medium text-[#202B25] focus:border-[#164B35] focus:outline-none"
        >
          <option value="">Any Deadline</option>
          <option value="4">Urgent (&lt; 4h)</option>
          <option value="12">Within 12h</option>
          <option value="24">Within 24h</option>
        </select>

        <select
          aria-label="Dietary type"
          value={filters.dietaryType}
          onChange={(e) => update('dietaryType', e.target.value)}
          className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2 text-xs font-medium text-[#202B25] focus:border-[#164B35] focus:outline-none"
        >
          <option value="all">Veg &amp; Non-Veg</option>
          <option value="veg">Vegetarian Only</option>
          <option value="non-veg">Non-Vegetarian</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAE3] pt-2.5">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#164B35] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(filters.availableOnly)}
            onChange={(e) => update('availableOnly', e.target.checked)}
            className="h-4 w-4 rounded border-[#cbd5cb] text-[#164B35] focus:ring-[#164B35]"
          />
          Show Available Donations Only
        </label>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#164B35] hover:bg-[#EAF2E8]"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
        </button>
      </div>
    </div>
  );
}
