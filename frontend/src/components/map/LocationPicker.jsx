import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { CheckCircle2, MapPin } from 'lucide-react';
import MapSearchBar from './MapSearchBar';
import Button from '../common/Button';
import { MAP_ATTRIBUTION, MAP_TILE_URL, reverseGeocode } from '../../services/mapService';
import { useGeolocation } from '../../hooks/useGeolocation';
import { getPickupIcon } from './markerIcons';
import { isValidCoords, WEST_BENGAL_DEFAULT_CENTER } from '../../utils/mapUtils';

function RecenterHelper({ center }) {
  const map = useMap();
  useEffect(() => {
    if (isValidCoords(center)) {
      map.flyTo(center, Math.max(map.getZoom(), 14), { duration: 0.6 });
    }
  }, [center, map]);
  return null;
}

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

export default function LocationPicker({
  coordinates,
  address,
  onChangeLocation,
}) {
  const initial = isValidCoords(coordinates) ? coordinates : WEST_BENGAL_DEFAULT_CENTER;
  const [pin, setPin] = useState(initial);
  const [confirmed, setConfirmed] = useState(false);
  const [resolving, setResolving] = useState(false);
  const { coords: gpsCoords, status: geoStatus, error: geoError, requestLocation } = useGeolocation();

  useEffect(() => {
    if (isValidCoords(gpsCoords)) {
      handleSelectCoords(gpsCoords);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gpsCoords]);

  const handleSelectCoords = async (nextCoords, knownAddress = null, knownArea = null) => {
    setPin(nextCoords);
    setConfirmed(false);
    if (knownAddress) {
      onChangeLocation?.({
        coordinates: nextCoords,
        address: knownAddress,
        area: knownArea || 'Selected Location',
      });
      return;
    }
    setResolving(true);
    const rev = await reverseGeocode(nextCoords);
    setResolving(false);
    onChangeLocation?.({
      coordinates: nextCoords,
      address: rev?.address || `${nextCoords[0].toFixed(5)}, ${nextCoords[1].toFixed(5)}`,
      area: rev?.area || 'Custom Pin',
    });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-[#E5EAE3] bg-[#F4F6F1]/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#103B2B]">
          Search your locality, use current location, or click/drag the pin to set exact pickup point
        </p>
        {confirmed && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534]">
            <CheckCircle2 className="h-3.5 w-3.5" /> Location Confirmed
          </span>
        )}
      </div>

      <MapSearchBar
        onSelectLocation={(loc) => handleSelectCoords(loc.coordinates, loc.label, loc.area)}
        onUseCurrentLocation={requestLocation}
        geoStatus={geoStatus}
        geoError={geoError}
      />

      <div className="h-64 w-full overflow-hidden rounded-xl border border-[#E5EAE3] bg-white">
        <MapContainer
          center={pin}
          zoom={13}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer attribution={MAP_ATTRIBUTION} url={MAP_TILE_URL} />
          <RecenterHelper center={pin} />
          <ClickHandler onPick={(next) => handleSelectCoords(next)} />
          <Marker
            position={pin}
            draggable
            icon={getPickupIcon()}
            eventHandlers={{
              dragend(e) {
                const pos = e.target.getLatLng();
                handleSelectCoords([pos.lat, pos.lng]);
              },
            }}
          />
        </MapContainer>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5EAE3] bg-white p-3 text-xs sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-0.5">
          <p className="flex items-center gap-1.5 font-semibold text-[#103B2B]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
            <span className="truncate">
              {resolving ? 'Resolving address...' : address || 'Click on map to pick address'}
            </span>
          </p>
          <p className="text-[11px] text-[#78847B]">
            Coordinates: {Number(pin[0]).toFixed(5)}, {Number(pin[1]).toFixed(5)}
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant={confirmed ? 'secondary' : 'primary'}
          onClick={() => setConfirmed(true)}
        >
          {confirmed ? 'Confirmed' : 'Confirm Location'}
        </Button>
      </div>
    </div>
  );
}
