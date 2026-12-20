import { MapContainer, TileLayer } from 'react-leaflet';
import MapMarker from './MapMarker';

const DEFAULT_CENTER = [12.9616, 77.6146];

export default function FoodMap({ donations = [], onSelectDonation, heightClass = 'h-[420px]' }) {
  return (
    <div className={`overflow-hidden rounded-2xl border border-[#E4E9E2] bg-white p-1.5 shadow-sm ${heightClass}`}>
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={12}
        scrollWheelZoom={false}
        className="h-full w-full rounded-xl"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {donations.map((donation) => (
          <MapMarker
            key={donation.id}
            donation={donation}
            onSelect={onSelectDonation}
          />
        ))}
      </MapContainer>
    </div>
  );
}
