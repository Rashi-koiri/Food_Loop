import { Marker, Popup } from 'react-leaflet';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import { getDonationIcon } from './markerIcons';
import { formatDistance, isValidCoords } from '../../utils/mapUtils';

export default function DonationMarker({ donation, isSelected = false, onSelect }) {
  if (!isValidCoords(donation?.coordinates)) return null;

  return (
    <Marker
      position={donation.coordinates}
      icon={getDonationIcon(donation.status, isSelected)}
      eventHandlers={{
        click: () => onSelect?.(donation),
      }}
    >
      <Popup>
        <div className="p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge status={donation.status} />
            <span className="text-[11px] font-medium text-[#78847B]">
              {formatDistance(donation.distanceKm)}
            </span>
          </div>
          <p className="text-sm font-bold text-[#103B2B] leading-snug">{donation.foodName}</p>
          <p className="text-xs text-[#5A675E]">
            {donation.quantity} {donation.unit} · {donation.donorName}
          </p>
          <Button size="sm" fullWidth onClick={() => onSelect?.(donation)}>
            Select Donation
          </Button>
        </div>
      </Popup>
    </Marker>
  );
}
