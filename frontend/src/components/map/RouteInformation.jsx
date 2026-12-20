import { Clock, ExternalLink, MapPin, Navigation, Route } from 'lucide-react';
import {
  formatDistance,
  formatDurationMinutes,
  getExternalDirectionsUrl,
  getGoogleMapsDirectionsUrl,
} from '../../utils/mapUtils';

export default function RouteInformation({
  route,
  loading = false,
  originLabel,
  originCoords,
  destLabel,
  destCoords,
}) {
  const osmUrl = getExternalDirectionsUrl(originCoords, destCoords);
  const gmapsUrl = getGoogleMapsDirectionsUrl(originCoords, destCoords);

  return (
    <div className="fl-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF2E8] text-[#164B35]">
            <Route className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#103B2B]">Estimated Pickup Route</h3>
            <p className="text-[11px] text-[#78847B]">
              {route?.isEstimateOnly
                ? 'Road distance estimate (offline fallback)'
                : `Estimated via ${route?.provider || 'OSRM'}`}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2 rounded-xl bg-[#F4F6F1] p-3.5 text-xs">
        <p className="flex items-start gap-2 text-[#202B25]">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#164B35]" />
          <span>
            <strong>Origin:</strong> {originLabel || 'Selected starting point'}
          </span>
        </p>
        <p className="flex items-start gap-2 text-[#202B25]">
          <Navigation className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
          <span>
            <strong>Destination:</strong> {destLabel || 'Confirmed pickup location'}
          </span>
        </p>
      </div>

      {loading ? (
        <p className="text-xs text-[#78847B]">Calculating estimated route...</p>
      ) : route ? (
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-[#E5EAE3] bg-white p-3">
            <p className="text-[#78847B]">Estimated Distance</p>
            <p className="mt-0.5 text-base font-extrabold text-[#103B2B]">
              {formatDistance(route.distanceKm)}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5EAE3] bg-white p-3">
            <p className="flex items-center gap-1 text-[#78847B]">
              <Clock className="h-3 w-3" /> Est. Travel Time
            </p>
            <p className="mt-0.5 text-base font-extrabold text-[#103B2B]">
              {formatDurationMinutes(route.durationMin)}
            </p>
          </div>
        </div>
      ) : null}

      {(osmUrl || gmapsUrl) && (
        <div className="flex flex-wrap gap-2 pt-1">
          {gmapsUrl && (
            <a
              href={gmapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAE3] bg-white px-3 py-2 text-xs font-semibold text-[#164B35] hover:bg-[#EAF2E8]"
            >
              Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          {osmUrl && (
            <a
              href={osmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAE3] bg-white px-3 py-2 text-xs font-semibold text-[#5A675E] hover:bg-[#EAF2E8] hover:text-[#164B35]"
            >
              OpenStreetMap Route <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      <p className="text-[11px] text-[#78847B]">
        Note: Shows confirmed pickup/destination locations and an estimated route — not live courier GPS tracking.
      </p>
    </div>
  );
}
