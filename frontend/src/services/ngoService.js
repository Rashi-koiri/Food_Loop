import { MOCK_USERS } from '../data/mockUsers';
import { INITIAL_NGO_REQUESTS } from '../data/mockRequests';
import { calculateDistanceKm, isValidCoords, WEST_BENGAL_DEFAULT_CENTER } from '../utils/mapUtils';
import { apiRequest, createApiResponse, delay, USE_MOCK_API } from './api';

let userStore = [...MOCK_USERS];
let requestStore = [...INITIAL_NGO_REQUESTS];

export async function fetchAllUsers() {
  if (!USE_MOCK_API) {
    const res = await apiRequest('/api/admin/users');
    const users = (res.data || []).map((u) => ({
      ...u,
      role: (u.role || 'donor').toLowerCase(),
      organizationName: u.organization_name || u.name,
      verified: Boolean(u.is_verified),
      status: (u.status || 'active').toLowerCase(),
      joinedAt: u.created_at ? String(u.created_at).slice(0, 10) : '',
    }));
    return createApiResponse(users);
  }
  await delay(280);
  return createApiResponse([...userStore]);
}

export async function verifyNgoUser(userId) {
  if (!USE_MOCK_API) {
    return apiRequest(`/api/admin/users/${userId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ is_verified: true }),
    });
  }
  await delay(400);
  userStore = userStore.map((u) =>
    u.id === userId ? { ...u, verified: true, status: 'active' } : u
  );
  const updated = userStore.find((u) => u.id === userId);
  return createApiResponse(updated, 'NGO verified in demo mode.');
}

export async function toggleUserStatus(userId) {
  if (!USE_MOCK_API) {
    return apiRequest(`/admin/users/${userId}/toggle-active`, {
      method: 'PATCH',
    });
  }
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
  if (!USE_MOCK_API) {
    const res = await apiRequest('/api/requests');
    const mapped = (res.data || []).map((r) => ({
      id: String(r.id),
      donationId: r.donation_id || null,
      foodName: r.food_name || r.category || 'Food Request',
      donorName: r.ngo_name || 'NGO Request',
      status: (r.status || 'open').toLowerCase(),
      notes: r.notes || '',
      requestedAt: r.created_at,
    }));
    return createApiResponse(mapped);
  }
  await delay(260);
  return createApiResponse([...requestStore]);
}

export async function updateNgoRequestStatus(requestId, status, donationId = null) {
  if (!USE_MOCK_API) {
    const targetId = donationId || requestId;
    const statusMap = {
      scheduled: 'pickup_scheduled',
      collected: 'in_transit',
      picked_up: 'in_transit',
    };
    const backendStatus = statusMap[status] || status;
    const res = await apiRequest(`/donations/${targetId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: backendStatus }),
    });
    return createApiResponse({
      id: String(requestId),
      donationId: res.data.id,
      foodName: res.data.title,
      donorName: res.data.donor_name || 'Partner Donor',
      status: res.data.status,
      notes: res.data.claim?.notes || '',
      requestedAt: res.data.claim?.claimed_at || res.data.created_at,
    });
  }
  await delay(320);
  requestStore = requestStore.map((r) => (r.id === requestId ? { ...r, status } : r));
  const updated = requestStore.find((r) => r.id === requestId);
  return createApiResponse(updated, `Request marked ${status} (demo).`);
}

/**
 * Returns sample NGOs enriched with distance from a reference coordinate.
 */
export async function fetchNearbyNgos(referenceCoords = WEST_BENGAL_DEFAULT_CENTER) {
  const origin = isValidCoords(referenceCoords) ? referenceCoords : WEST_BENGAL_DEFAULT_CENTER;
  if (!USE_MOCK_API) {
    const ngos = userStore
      .filter((u) => u.role === 'ngo')
      .map((ngo) => ({
        ...ngo,
        distanceKm: calculateDistanceKm(origin, ngo.coordinates),
      }))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    return createApiResponse(ngos);
  }

  await delay(220);
  const ngos = userStore
    .filter((u) => u.role === 'ngo')
    .map((ngo) => ({
      ...ngo,
      distanceKm: calculateDistanceKm(origin, ngo.coordinates),
    }))
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

  return createApiResponse(ngos);
}
