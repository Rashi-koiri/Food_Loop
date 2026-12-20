import { calculateDistanceKm, isValidCoords } from '../utils/mapUtils';

export const MAP_TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

export const MAP_ATTRIBUTION =
  import.meta.env.VITE_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const GEOCODING_URL = (
  import.meta.env.VITE_GEOCODING_API_URL || 'https://nominatim.openstreetmap.org'
).replace(/\/$/, '');

const ROUTING_URL = (
  import.meta.env.VITE_ROUTING_API_URL || 'https://router.project-osrm.org'
).replace(/\/$/, '');

/**
 * Local West Bengal fallback localities used only when the public geocoder
 * is unreachable or rate-limited.
 */
const WB_FALLBACK_PLACES = [
  { label: 'Park Street, Kolkata, West Bengal 700016', coordinates: [22.5535, 88.3523], area: 'Park Street' },
  { label: 'Salt Lake Sector V, Bidhannagar, Kolkata, West Bengal 700091', coordinates: [22.5735, 88.4331], area: 'Salt Lake Sector V' },
  { label: 'Ballygunge, Kolkata, West Bengal 700019', coordinates: [22.528, 88.3659], area: 'Ballygunge' },
  { label: 'Howrah Maidan, Howrah, West Bengal 711101', coordinates: [22.5858, 88.3292], area: 'Howrah' },
  { label: 'New Town Action Area I, Kolkata, West Bengal 700156', coordinates: [22.5806, 88.4586], area: 'New Town' },
  { label: 'Jadavpur, Kolkata, West Bengal 700032', coordinates: [22.4989, 88.3714], area: 'Jadavpur' },
  { label: 'Behala, Kolkata, West Bengal 700034', coordinates: [22.4981, 88.3137], area: 'Behala' },
  { label: 'Dumdum, North 24 Parganas, West Bengal 700028', coordinates: [22.6225, 88.4209], area: 'Dumdum' },
  { label: 'Siliguri, Darjeeling, West Bengal 734001', coordinates: [26.7271, 88.3953], area: 'Siliguri' },
  { label: 'Durgapur, Paschim Bardhaman, West Bengal 713216', coordinates: [23.5204, 87.3119], area: 'Durgapur' },
];

/**
 * Forward geocoding biased toward India / West Bengal.
 */
export async function searchLocations(query) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) return [];

  const qLower = trimmed.toLowerCase();
  const localMatches = WB_FALLBACK_PLACES.filter(
    (p) =>
      p.label.toLowerCase().includes(qLower) || p.area.toLowerCase().includes(qLower)
  ).map((p, idx) => ({
    id: `local-${idx}`,
    label: p.label,
    area: p.area,
    coordinates: p.coordinates,
    source: 'local-fallback',
  }));

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `${GEOCODING_URL}/search?format=jsonv2&countrycodes=in&limit=5&addressdetails=1&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timer);

    if (!res.ok) return localMatches;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return localMatches;

    return data.map((item) => ({
      id: String(item.place_id),
      label: item.display_name,
      area:
        item.address?.suburb ||
        item.address?.city_district ||
        item.address?.city ||
        item.address?.town ||
        item.address?.state_district ||
        'West Bengal',
      coordinates: [Number(item.lat), Number(item.lon)],
      source: 'nominatim',
    }));
  } catch {
    return localMatches;
  }
}

/**
 * Reverse geocode [lat, lng] to a human-readable address.
 */
export async function reverseGeocode(coords) {
  if (!isValidCoords(coords)) return null;
  const [lat, lng] = coords;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const url = `${GEOCODING_URL}/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error('Reverse geocode unavailable');
    const data = await res.json();
    return {
      address: data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      area:
        data.address?.suburb ||
        data.address?.city_district ||
        data.address?.city ||
        data.address?.town ||
        'Selected Location',
    };
  } catch {
    return {
      address: `Coordinates: ${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`,
      area: 'Custom Pin',
    };
  }
}

/**
 * Fetch estimated driving route between origin [lat, lng] and destination [lat, lng].
 * Falls back to straight-line + road-factor estimate if OSRM is unavailable.
 */
export async function fetchPickupRoute(originCoords, destCoords) {
  if (!isValidCoords(originCoords) || !isValidCoords(destCoords)) {
    return null;
  }

  const [oLat, oLng] = originCoords.map(Number);
  const [dLat, dLng] = destCoords.map(Number);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `${ROUTING_URL}/route/v1/driving/${oLng},${oLat};${dLng},${dLat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) throw new Error('Routing unavailable');
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) throw new Error('No route found');

    return {
      polyline: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      distanceKm: Number((route.distance / 1000).toFixed(1)),
      durationMin: Math.max(2, Math.round(route.duration / 60)),
      isEstimateOnly: false,
      provider: 'OSRM',
    };
  } catch {
    const straightKm = calculateDistanceKm([oLat, oLng], [dLat, dLng]) || 1;
    const roadEstimateKm = Number((straightKm * 1.28).toFixed(1));
    return {
      polyline: [
        [oLat, oLng],
        [dLat, dLng],
      ],
      distanceKm: roadEstimateKm,
      durationMin: Math.max(5, Math.round((roadEstimateKm / 24) * 60)),
      isEstimateOnly: true,
      provider: 'Distance Estimate',
    };
  }
}
