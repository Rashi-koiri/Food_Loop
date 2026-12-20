import { useEffect, useRef, useState } from 'react';
import { Loader2, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { searchLocations } from '../../services/mapService';

export default function MapSearchBar({
  onSelectLocation,
  onUseCurrentLocation,
  geoStatus = 'idle',
  geoError = '',
  placeholder = 'Search locality, city, PIN code (e.g. Park Street, 700016)...',
  className = '',
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      const found = await searchLocations(q);
      setResults(found);
      setSearching(false);
      setOpen(true);
    }, 320);
    return () => clearTimeout(timer);
  }, [query]);

  const handlePick = (item) => {
    setQuery(item.area || item.label);
    setOpen(false);
    onSelectLocation?.(item);
  };

  return (
    <div ref={wrapperRef} className={`relative space-y-1.5 ${className}`}>
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78847B]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length > 0 && setOpen(true)}
            placeholder={placeholder}
            aria-label="Search location"
            className="w-full rounded-xl border border-[#E5EAE3] bg-white/95 py-2.5 pl-10 pr-9 text-sm text-[#202B25] placeholder:text-[#98A39B] shadow-xs backdrop-blur-sm focus:border-[#164B35] focus:outline-none focus:ring-2 focus:ring-[#164B35]/20"
          />
          {searching ? (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#2E7650]" />
          ) : query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
                setOpen(false);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[#78847B] hover:text-[#164B35]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {onUseCurrentLocation && (
          <button
            type="button"
            onClick={onUseCurrentLocation}
            disabled={geoStatus === 'requesting'}
            title="Use current GPS location"
            className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-[#d6e2d3] bg-[#EAF2E8] px-3.5 text-xs font-semibold text-[#164B35] transition-colors hover:bg-[#dcead8] disabled:opacity-60"
          >
            {geoStatus === 'requesting' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LocateFixed className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">My Location</span>
          </button>
        )}
      </div>

      {/* Suggestions Dropdown */}
      {open && results.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-[1050] mt-1 max-h-60 overflow-y-auto rounded-2xl border border-[#E5EAE3] bg-white p-1.5 shadow-xl"
        >
          {results.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => handlePick(item)}
                className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-[#EAF2E8]"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
                <span className="line-clamp-2 text-[#202B25]">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {geoError && (
        <p className="rounded-lg border border-[#fde68a] bg-[#fef3c7]/80 px-3 py-1.5 text-xs text-[#92400E]">
          {geoError}
        </p>
      )}
    </div>
  );
}
