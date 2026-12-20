import { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { AlertTriangle } from 'lucide-react';
import DonationMarker from './DonationMarker';
import NGOMarker from './NGOMarker';
import {
  getClusterIcon,
  getDestinationIcon,
  getPickupIcon,
  getUserLocationIcon,
} from './markerIcons';
import { MAP_ATTRIBUTION, MAP_TILE_URL } from '../../services/mapService';
import {
  clusterMarkers,
  isValidCoords,
  WEST_BENGAL_DEFAULT_CENTER,
} from '../../utils/mapUtils';

function MapController({ center, zoomTarget, onZoomChange }) {
  const map = useMap();

  useEffect(() => {
    if (isValidCoords(center)) {
      map.flyTo(center, zoomTarget || map.getZoom(), { duration: 0.65 });
    }
  }, [center, zoomTarget, map]);

  useMapEvents({
    zoomend() {
      onZoomChange?.(map.getZoom());
    },
  });

  return null;
}

export default function FoodLoopMap({
  donations = [],
  ngos = [],
  center = WEST_BENGAL_DEFAULT_CENTER,
  zoom = 12,
  userLocation = null,
  selectedDonationId = null,
  selectedNgoId = null,
  onSelectDonation,
  onSelectNgo,
  routePolyline = null,
  routeOrigin = null,
  routeDestination = null,
  heightClass = 'h-[460px]',
}) {
  const [currentZoom, setCurrentZoom] = useState(zoom);
  const [tileError, setTileError] = useState(false);

  const safeCenter = isValidCoords(center) ? center : WEST_BENGAL_DEFAULT_CENTER;

  const clusteredDonations = useMemo(
    () => clusterMarkers(donations, currentZoom, (d) => d.coordinates),
    [donations, currentZoom]
  );

  if (tileError) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl border border-[#E5EAE3] bg-[#F4F6F1] p-6 text-center ${heightClass}`}
      >
        <AlertTriangle className="h-8 w-8 text-[#D97706]" />
        <p className="mt-2 text-sm font-bold text-[#103B2B]">Map tiles temporarily unavailable</p>
        <p className="mt-1 max-w-sm text-xs text-[#5A675E]">
          You can continue browsing all donations and NGOs using the list view.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[#E5EAE3] bg-white p-1.5 shadow-sm ${heightClass}`}
    >
      <MapContainer
        center={safeCenter}
        zoom={zoom}
        scrollWheelZoom={false}
        className="h-full w-full rounded-xl"
      >
        <TileLayer
          attribution={MAP_ATTRIBUTION}
          url={MAP_TILE_URL}
          eventHandlers={{
            tileerror: () => setTileError(false), // tolerate single-tile hiccups without killing map
          }}
        />
        <MapController
          center={safeCenter}
          zoomTarget={zoom}
          onZoomChange={setCurrentZoom}
        />

        {/* User / Organization Reference Pin */}
        {isValidCoords(userLocation) && (
          <Marker position={userLocation} icon={getUserLocationIcon()} />
        )}

        {/* Clustered / Single Donation Markers */}
        {clusteredDonations.map((entry) =>
          entry.type === 'cluster' ? (
            <ClusterPin
              key={entry.id}
              position={entry.coordinates}
              count={entry.count}
            />
          ) : (
            <DonationMarker
              key={entry.item.id}
              donation={entry.item}
              isSelected={entry.item.id === selectedDonationId}
              onSelect={onSelectDonation}
            />
          )
        )}

        {/* NGO Markers */}
        {ngos.map((ngo) => (
          <NGOMarker
            key={ngo.id}
            ngo={ngo}
            isSelected={ngo.id === selectedNgoId}
            onSelect={onSelectNgo}
          />
        ))}

        {/* Pickup / Delivery Estimated Route */}
        {Array.isArray(routePolyline) && routePolyline.length >= 2 && (
          <Polyline
            positions={routePolyline}
            pathOptions={{
              color: '#164B35',
              weight: 4,
              opacity: 0.85,
              dashArray: '8 6',
            }}
          />
        )}
        {isValidCoords(routeOrigin) && (
          <Marker position={routeOrigin} icon={getPickupIcon()} />
        )}
        {isValidCoords(routeDestination) && (
          <Marker position={routeDestination} icon={getDestinationIcon()} />
        )}
      </MapContainer>
    </div>
  );
}

function ClusterPin({ position, count }) {
  const map = useMap();
  return (
    <Marker
      position={position}
      icon={getClusterIcon(count)}
      eventHandlers={{
        click: () => map.flyTo(position, Math.min(16, map.getZoom() + 2), { duration: 0.45 }),
      }}
    />
  );
}
