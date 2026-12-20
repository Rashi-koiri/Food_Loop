import L from 'leaflet';
import { Marker, Popup } from 'react-leaflet';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';

function createMarkerIcon(status) {
  const color =
    status === 'available'
      ? '#164B35'
      : status === 'claimed'
        ? '#D97706'
        : status === 'picked_up'
          ? '#0284C7'
          : '#2E7650';

  return L.divIcon({
    className: 'foodloop-marker',
    html: `<div style="
      width: 28px;
      height: 28px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      background: ${color};
      border: 3px solid #FFFFFF;
      box-shadow: 0 3px 10px rgba(0,0,0,0.28);
      display: flex;
      align-items: center;
      justify-content: center;
    "><div style="
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #8ABF69;
      transform: rotate(45deg);
    "></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
}

export default function MapMarker({ donation, onSelect }) {
  if (!donation?.coordinates || donation.coordinates.length !== 2) return null;

  return (
    <Marker position={donation.coordinates} icon={createMarkerIcon(donation.status)}>
      <Popup>
        <div className="p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge status={donation.status} />
            <span className="text-[11px] font-medium text-[#78847B]">{donation.distanceKm} km</span>
          </div>
          <p className="text-sm font-bold text-[#103B2B] leading-snug">{donation.foodName}</p>
          <p className="text-xs text-[#5A675E]">
            {donation.quantity} {donation.unit} · {donation.donorName}
          </p>
          <Button size="sm" fullWidth onClick={() => onSelect?.(donation)}>
            Inspect Listing
          </Button>
        </div>
      </Popup>
    </Marker>
  );
}
