import { RotateCcw, Search } from 'lucide-react';
import { FOOD_CATEGORIES } from '../../data/mockDonations';

export default function DonationFilters({ filters, onChange, onReset }) {
  const handleField = (key, value) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="fl-card p-4 sm:p-5">
      <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-12">
        {/* Search */}
        <div className="relative lg:col-span-4">
          <label htmlFor="filter-search" className="sr-only">
            Search donations
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78847B]" />
          <input
            id="filter-search"
            type="text"
            value={filters.search}
            onChange={(e) => handleField('search', e.target.value)}
            placeholder="Search food, donor, or area..."
            className="w-full rounded-xl border border-[#E4E9E2] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#202B25] placeholder:text-[#98A39B] focus:border-[#164B35] focus:outline-none focus:ring-2 focus:ring-[#164B35]/20"
          />
        </div>

        {/* Category */}
        <div className="lg:col-span-2">
          <label htmlFor="filter-category" className="sr-only">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => handleField('category', e.target.value)}
            className="w-full rounded-xl border border-[#E4E9E2] bg-white px-3 py-2.5 text-sm text-[#202B25] focus:border-[#164B35] focus:outline-none"
          >
            <option value="all">All Categories</option>
            {FOOD_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Distance */}
        <div className="lg:col-span-2">
          <label htmlFor="filter-distance" className="sr-only">
            Distance
          </label>
          <select
            id="filter-distance"
            value={filters.maxDistance}
            onChange={(e) => handleField('maxDistance', e.target.value)}
            className="w-full rounded-xl border border-[#E4E9E2] bg-white px-3 py-2.5 text-sm text-[#202B25] focus:border-[#164B35] focus:outline-none"
          >
            <option value="">Any Distance</option>
            <option value="2">Within 2 km</option>
            <option value="5">Within 5 km</option>
            <option value="10">Within 10 km</option>
          </select>
        </div>

        {/* Dietary */}
        <div className="lg:col-span-2">
          <label htmlFor="filter-dietary" className="sr-only">
            Dietary type
          </label>
          <select
            id="filter-dietary"
            value={filters.dietaryType}
            onChange={(e) => handleField('dietaryType', e.target.value)}
            className="w-full rounded-xl border border-[#E4E9E2] bg-white px-3 py-2.5 text-sm text-[#202B25] focus:border-[#164B35] focus:outline-none"
          >
            <option value="all">Veg & Non-Veg</option>
            <option value="veg">Vegetarian Only</option>
            <option value="non-veg">Non-Vegetarian</option>
          </select>
        </div>

        {/* Pickup Deadline */}
        <div className="lg:col-span-2">
          <label htmlFor="filter-deadline" className="sr-only">
            Pickup deadline
          </label>
          <select
            id="filter-deadline"
            value={filters.deadlineHours || ''}
            onChange={(e) => handleField('deadlineHours', e.target.value)}
            className="w-full rounded-xl border border-[#E4E9E2] bg-white px-3 py-2.5 text-sm text-[#202B25] focus:border-[#164B35] focus:outline-none"
          >
            <option value="">Any Deadline</option>
            <option value="4">Urgent (&lt; 4h)</option>
            <option value="12">Within 12h</option>
            <option value="24">Within 24h</option>
          </select>
        </div>
      </div>

      {/* Availability Filter Pills */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAE3] pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { value: 'all', label: 'All Availability' },
            { value: 'available', label: 'Available Now' },
            { value: 'claimed', label: 'Claimed' },
            { value: 'picked_up', label: 'Picked Up' },
            { value: 'completed', label: 'Completed' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => handleField('status', opt.value)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                filters.status === opt.value
                  ? 'bg-[#164B35] text-white'
                  : 'bg-[#F4F6F1] text-[#5A675E] hover:bg-[#EAF2E8]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#164B35] hover:bg-[#EAF2E8]"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>
    </div>
  );
}
