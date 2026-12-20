import { MOCK_USERS } from '../data/mockUsers';
import { INITIAL_NGO_REQUESTS } from '../data/mockRequests';
import { calculateDistanceKm, isValidCoords, WEST_BENGAL_DEFAULT_CENTER } from '../utils/mapUtils';
import { createApiResponse, delay } from './api';

let userStore = [...MOCK_USERS];
let requestStore = [...INITIAL_NGO_REQUESTS];

export async function fetchAllUsers() {
  await delay(280);
  return createApiResponse([...userStore]);
}

export async function verifyNgoUser(userId) {
  await delay(400);
  userStore = userStore.map((u) =>
    u.id === userId ? { ...u, verified: true, status: 'active' } : u
  );
  const updated = userStore.find((u) => u.id === userId);
  return createApiResponse(updated, 'NGO verified in demo mode.');
}

export async function toggleUserStatus(userId) {
  await delay(350);
  userStore = userStore.map((u) =>
    u.id === userId
      ? { ...u, status: u.status === 'active' ? 'suspended' : 'active' }
      : u
  );
  const updated = userStore.find((u) => u.id === userId);
  return createApiResponse(updated, 'User status updated (demo).');
}

export async function fetchNgoRequests() {
  await delay(260);
  return createApiResponse([...requestStore]);
}

export async function updateNgoRequestStatus(requestId, status) {
  await delay(320);
  requestStore = requestStore.map((r) => (r.id === requestId ? { ...r, status } : r));
  const updated = requestStore.find((r) => r.id === requestId);
  return createApiResponse(updated, `Request marked ${status} (demo).`);
}

/**
 * Returns sample NGOs enriched with distance from a reference coordinate.
 */
export async function fetchNearbyNgos(referenceCoords = WEST_BENGAL_DEFAULT_CENTER) {
  await delay(220);
  const origin = isValidCoords(referenceCoords) ? referenceCoords : WEST_BENGAL_DEFAULT_CENTER;
  const ngos = userStore
    .filter((u) => u.role === 'ngo')
    .map((ngo) => ({
      ...ngo,
      distanceKm: calculateDistanceKm(origin, ngo.coordinates),
    }))
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

  return createApiResponse(ngos);
}
