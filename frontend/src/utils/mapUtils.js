/**
 * Geospatial helpers: coordinate validation, Haversine distance,
 * zoom-aware marker clustering, and external navigation links.
 */

export const WEST_BENGAL_DEFAULT_CENTER = [
  Number(import.meta.env.VITE_DEFAULT_MAP_LAT) || 22.5726,
  Number(import.meta.env.VITE_DEFAULT_MAP_LNG) || 88.3639,
];

export function isValidCoords(coords) {
  return (
    Array.isArray(coords) &&
    coords.length === 2 &&
    Number.isFinite(Number(coords[0])) &&
    Number.isFinite(Number(coords[1])) &&
    Math.abs(Number(coords[0])) <= 90 &&
    Math.abs(Number(coords[1])) <= 180
  );
}

/**
 * Computes straight-line Haversine distance in kilometers between two [lat, lng] pairs.
 */
export function calculateDistanceKm(fromCoords, toCoords) {
  if (!isValidCoords(fromCoords) || !isValidCoords(toCoords)) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const [lat1, lon1] = fromCoords.map(Number);
  const [lat2, lon2] = toCoords.map(Number);
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export function formatDistance(km) {
  if (km == null || Number.isNaN(Number(km))) return 'Distance unavailable';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${Number(km).toFixed(1)} km`;
}

export function formatDurationMinutes(minutes) {
  if (minutes == null || Number.isNaN(Number(minutes))) return '—';
  const mins = Math.round(Number(minutes));
  if (mins < 60) return `~${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `~${hrs}h ${rem}m` : `~${hrs}h`;
}

/**
 * Lightweight spatial grid clustering based on current map zoom.
 * Prevents marker overcrowding without external React-19 incompatible plugins.
 */
export function clusterMarkers(items = [], zoom = 12, getCoords = (item) => item.coordinates) {
  const valid = items.filter((item) => isValidCoords(getCoords(item)));
  if (zoom >= 14 || valid.length <= 4) {
    return valid.map((item) => ({ type: 'single', item, coordinates: getCoords(item) }));
  }

  // Grid size shrinks as zoom increases
  const cellDeg = zoom <= 9 ? 0.14 : zoom <= 11 ? 0.045 : zoom === 12 ? 0.022 : 0.011;
  const buckets = new Map();

  for (const item of valid) {
    const [lat, lng] = getCoords(item).map(Number);
    const key = `${Math.floor(lat / cellDeg)}:${Math.floor(lng / cellDeg)}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(item);
  }

  const output = [];
  for (const group of buckets.values()) {
    if (group.length === 1) {
      output.push({ type: 'single', item: group[0], coordinates: getCoords(group[0]) });
    } else {
      const avgLat =
        group.reduce((sum, i) => sum + Number(getCoords(i)[0]), 0) / group.length;
      const avgLng =
        group.reduce((sum, i) => sum + Number(getCoords(i)[1]), 0) / group.length;
      output.push({
        type: 'cluster',
        id: `cluster-${group.map((g) => g.id).join('-')}`,
        count: group.length,
        items: group,
        coordinates: [avgLat, avgLng],
      });
    }
  }
  return output;
}

export function getExternalDirectionsUrl(originCoords, destCoords) {
  if (!isValidCoords(destCoords)) return null;
  const [dLat, dLng] = destCoords;
  if (isValidCoords(originCoords)) {
    const [oLat, oLng] = originCoords;
    return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${oLat}%2C${oLng}%3B${dLat}%2C${dLng}`;
  }
  return `https://www.openstreetmap.org/?mlat=${dLat}&mlon=${dLng}#map=15/${dLat}/${dLng}`;
}

export function getGoogleMapsDirectionsUrl(originCoords, destCoords) {
  if (!isValidCoords(destCoords)) return null;
  const dest = `${destCoords[0]},${destCoords[1]}`;
  if (isValidCoords(originCoords)) {
    const origin = `${originCoords[0]},${originCoords[1]}`;
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dest)}`;
}
