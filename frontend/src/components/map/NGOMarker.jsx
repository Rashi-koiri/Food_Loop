import { Marker, Popup } from 'react-leaflet';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import { getNgoIcon } from './markerIcons';
import { formatDistance, isValidCoords } from '../../utils/mapUtils';

export default function NGOMarker({ ngo, isSelected = false, onSelect }) {
  if (!isValidCoords(ngo?.coordinates)) return null;

  return (
    <Marker
      position={ngo.coordinates}
      icon={getNgoIcon(isSelected)}
      eventHandlers={{
        click: () => onSelect?.(ngo),
      }}
    >
      <Popup>
        <div className="p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge status={ngo.verified ? 'verified' : 'pending_verification'} />
            <span className="text-[11px] font-medium text-[#78847B]">
              {formatDistance(ngo.distanceKm)}
            </span>
          </div>
          <p className="text-sm font-bold text-[#103B2B] leading-snug">
            {ngo.organizationName || ngo.name}
          </p>
          <p className="text-xs text-[#5A675E]">
            {ngo.area || ngo.city} · Capacity ~{ngo.capacityKg || 100} kg
          </p>
          <Button size="sm" variant="secondary" fullWidth onClick={() => onSelect?.(ngo)}>
            View NGO Details
          </Button>
        </div>
      </Popup>
    </Marker>
  );
}
