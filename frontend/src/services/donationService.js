import { INITIAL_DONATIONS } from '../data/mockDonations';
import { calculateDistanceKm, isValidCoords } from '../utils/mapUtils';
import { ApiError, apiRequest, createApiResponse, delay, USE_MOCK_API } from './api';

function mapBackendDonationToUi(d, referenceCoords) {
  const lat = Number(d.latitude ?? d.lat ?? 22.5726);
  const lng = Number(d.longitude ?? d.lng ?? 88.3639);
  const coords = [lat, lng];
  const dist = isValidCoords(referenceCoords)
    ? calculateDistanceKm(referenceCoords, coords)
    : null;
  const qty = Number(d.quantity) || 1;
  const estimatedMeals = d.unit === 'meals' ? qty : Math.round(qty * 2.2);
  const rawStatus = (d.status || 'LISTED').toLowerCase();
  const uiStatus = rawStatus === 'listed' ? 'available' : rawStatus;

  return {
    id: d.id,
    foodName: d.food_name || d.title || 'Surplus Food',
    category: (d.category || d.food_category || 'other').toLowerCase(),
    description: d.description || '',
    quantity: qty,
    unit: d.unit || 'meals',
    estimatedMeals,
    estimatedValueINR: estimatedMeals * 60,
    dietaryType: (d.food_type || 'VEG').toLowerCase(),
    preparedAt: d.prepared_at || d.created_at,
    bestBefore: d.pickup_deadline || d.expiry_time,
    pickupAddress: d.pickup_address || '',
    area: d.pickup_address || '',
    coordinates: coords,
    distanceKm: d.distance_km ?? dist ?? 2.5,
    donorId: d.donor_id,
    donorName: d.donor_name || 'Partner Donor',
    status: uiStatus,
    urgencyLevel: d.urgency_level ? d.urgency_level.toLowerCase() : null,
    urgencyScore: d.urgency_score ?? null,
    claimedBy: d.matched_ngo_id
      ? {
          id: d.matched_ngo_id,
          name: d.matched_ngo_name || 'Verified NGO',
          pickupWindow: 'Scheduled pickup',
        }
      : null,
    imageUrl:
      d.image_url ||
      'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80',
    timeline: [
      {
        step: 'submitted',
        label: 'Donation submitted',
        completed: true,
        time: d.created_at,
        note: `Listed by ${d.donor_name || 'Donor'}`,
      },
      {
        step: 'claimed',
        label: 'NGO claimed donation',
        completed: uiStatus !== 'available',
        time: null,
        note: uiStatus !== 'available' ? 'Matched with NGO' : 'Awaiting NGO request',
      },
      {
        step: 'scheduled',
        label: 'Pickup scheduled',
        completed: ['accepted', 'picked_up', 'in_transit', 'delivered', 'completed'].includes(uiStatus),
        time: null,
        note: 'Pickup window',
      },
      {
        step: 'collected',
        label: 'Food collected',
        completed: ['picked_up', 'in_transit', 'delivered', 'completed'].includes(uiStatus),
        time: null,
        note: 'Collection status',
      },
      {
        step: 'completed',
        label: 'Donation completed',
        completed: ['delivered', 'completed'].includes(uiStatus),
        time: null,
        note: 'Delivery status',
      },
    ],
  };
}

/**
 * In-memory mock store for donations during the current browser session.
 * All changes are clearly marked as local demo actions (not persisted to a backend).
 */
let donationStore = INITIAL_DONATIONS.map((item) => ({
  ...item,
  timeline: item.timeline.map((t) => ({ ...t })),
}));

export async function fetchDonations(filters = {}) {
  if (!USE_MOCK_API) {
    const params = new URLSearchParams();
    if (filters.availableOnly) params.set('status', 'LISTED');
    else if (filters.status && filters.status !== 'all') {
      params.set('status', filters.status === 'available' ? 'LISTED' : filters.status.toUpperCase());
    }
    if (filters.category && filters.category !== 'all') params.set('category', filters.category.toUpperCase());
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    if (isValidCoords(filters.referenceCoords)) {
      params.set('latitude', String(filters.referenceCoords[0]));
      params.set('longitude', String(filters.referenceCoords[1]));
    }
    if (filters.maxDistance && Number(filters.maxDistance) > 0) {
      params.set('radius_km', String(filters.maxDistance));
    }

    const qs = params.toString();
    const res = await apiRequest(`/api/donations${qs ? `?${qs}` : ''}`);
    let mapped = (res.data || []).map((d) => mapBackendDonationToUi(d, filters.referenceCoords));
    if (filters.donorId) {
      mapped = mapped.filter((d) => String(d.donorId) === String(filters.donorId));
    }
    return createApiResponse(mapped);
  }

  await delay(300);

  let results = [...donationStore];

  if (isValidCoords(filters.referenceCoords)) {
    results = results.map((d) => ({
      ...d,
      distanceKm: calculateDistanceKm(filters.referenceCoords, d.coordinates) ?? d.distanceKm,
    }));
  }

  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    results = results.filter(
      (d) =>
        d.foodName.toLowerCase().includes(q) ||
        d.donorName.toLowerCase().includes(q) ||
        d.area.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q)
    );
  }

  if (filters.category && filters.category !== 'all') {
    results = results.filter((d) => d.category === filters.category);
  }

  if (filters.dietaryType && filters.dietaryType !== 'all') {
    results = results.filter((d) => d.dietaryType === filters.dietaryType);
  }

  if (filters.availableOnly) {
    results = results.filter((d) => d.status === 'available');
  } else if (filters.status && filters.status !== 'all') {
    results = results.filter((d) => d.status === filters.status);
  }

  if (filters.minQuantity && Number(filters.minQuantity) > 0) {
    results = results.filter((d) => Number(d.quantity) >= Number(filters.minQuantity));
  }

  if (filters.maxDistance && Number(filters.maxDistance) > 0) {
    results = results.filter((d) => d.distanceKm <= Number(filters.maxDistance));
  }

  if (filters.deadlineHours && Number(filters.deadlineHours) > 0) {
    const cutoff = Date.now() + Number(filters.deadlineHours) * 3600 * 1000;
    results = results.filter((d) => {
      const t = new Date(d.bestBefore).getTime();
      return !Number.isNaN(t) && t <= cutoff && t >= Date.now();
    });
  }

  if (filters.donorId) {
    results = results.filter((d) => d.donorId === filters.donorId);
  }

  return createApiResponse(results);
}

export async function fetchDonationById(id) {
  if (!USE_MOCK_API) {
    const res = await apiRequest(`/api/donations/${id}`);
    return createApiResponse(mapBackendDonationToUi(res.data));
  }
  await delay(200);
  const found = donationStore.find((d) => d.id === id);
  if (!found) {
    throw new ApiError('Donation not found.', 404, 'NOT_FOUND');
  }
  return createApiResponse(found);
}

export async function createDonation(payload, currentUser) {
  if (!USE_MOCK_API) {
    const coords = Array.isArray(payload.coordinates) ? payload.coordinates : [22.5726, 88.3639];
    const allowedCats = ['COOKED_MEALS', 'PRODUCE', 'BAKERY', 'DAIRY', 'PACKAGED', 'OTHER'];
    const upperCat = (payload.category || 'OTHER').toUpperCase();
    const allowedUnits = ['kg', 'meals', 'boxes', 'packets', 'liters'];
    const rawImg = payload.imagePreview;
    const safeImageUrl =
      typeof rawImg === 'string' && /^https?:\/\//i.test(rawImg) && rawImg.length <= 500
        ? rawImg
        : null;
    const res = await apiRequest('/api/donations', {
      method: 'POST',
      body: JSON.stringify({
        food_name: payload.foodName.trim(),
        description: payload.description?.trim() || null,
        category: allowedCats.includes(upperCat) ? upperCat : 'OTHER',
        food_type: (payload.dietaryType || 'VEG').toUpperCase() === 'NON_VEG' ? 'NON_VEG' : 'VEG',
        quantity: Number(payload.quantity) || 1,
        unit: allowedUnits.includes(payload.unit) ? payload.unit : 'meals',
        pickup_address: payload.pickupAddress.trim(),
        latitude: Number(coords[0]),
        longitude: Number(coords[1]),
        prepared_at: payload.preparedAt || new Date().toISOString(),
        pickup_deadline: payload.bestBefore,
        image_url: safeImageUrl,
      }),
    });
    return createApiResponse(mapBackendDonationToUi(res.data), 'Donation published.');
  }

  await delay(650);

  const nowIso = new Date().toISOString();
  const numericQty = Number(payload.quantity) || 1;
  const estimatedMeals =
    payload.unit === 'meals' || payload.unit === 'boxes'
      ? numericQty
      : Math.round(numericQty * 2.2);

  const newDonation = {
    id: `DON-${Math.floor(1043 + Math.random() * 8900)}`,
    foodName: payload.foodName.trim(),
    category: payload.category,
    description: payload.description.trim(),
    quantity: numericQty,
    unit: payload.unit,
    estimatedMeals,
    estimatedValueINR: estimatedMeals * 60,
    dietaryType: payload.dietaryType || 'veg',
    preparedAt: payload.preparedAt,
    bestBefore: payload.bestBefore,
    pickupAddress: payload.pickupAddress.trim(),
    area: payload.area || 'Bengaluru Central',
    coordinates: payload.coordinates || [12.9716 + (Math.random() - 0.5) * 0.04, 77.5946 + (Math.random() - 0.5) * 0.04],
    distanceKm: Number((1 + Math.random() * 4).toFixed(1)),
    donorId: currentUser?.id || 'usr-donor-01',
    donorName: currentUser?.organizationName || currentUser?.name || 'Demo Donor Kitchen',
    contactPerson: payload.contactPerson.trim(),
    contactPhone: payload.contactPhone.trim(),
    specialInstructions: payload.specialInstructions?.trim() || 'No special instructions provided.',
    status: 'available',
    claimedBy: null,
    imageUrl:
      payload.imagePreview ||
      'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80',
    timeline: [
      {
        step: 'submitted',
        label: 'Donation submitted',
        completed: true,
        time: nowIso,
        note: `Listed locally (demo) by ${currentUser?.organizationName || 'Donor'}`,
      },
      { step: 'claimed', label: 'NGO claimed donation', completed: false, time: null, note: 'Awaiting NGO request' },
      { step: 'scheduled', label: 'Pickup scheduled', completed: false, time: null, note: 'Pending confirmation' },
      { step: 'collected', label: 'Food collected', completed: false, time: null, note: 'Pending pickup' },
      { step: 'completed', label: 'Donation completed', completed: false, time: null, note: 'Pending delivery report' },
    ],
  };

  donationStore = [newDonation, ...donationStore];
  return createApiResponse(newDonation, 'Demo donation saved locally.');
}

export async function claimDonation(donationId, ngoUser) {
  if (!USE_MOCK_API) {
    const res = await apiRequest(`/api/matches/claim/${donationId}`, {
      method: 'POST',
      body: JSON.stringify({ notes: `Claimed by ${ngoUser?.organizationName || 'NGO'}` }),
    });
    return createApiResponse(res.data, 'Donation claimed.');
  }

  await delay(500);
  const index = donationStore.findIndex((d) => d.id === donationId);
  if (index === -1) {
    throw new ApiError('Donation not found.', 404, 'NOT_FOUND');
  }
  const target = donationStore[index];
  if (target.status !== 'available') {
    throw new ApiError('This donation is no longer available to claim.', 409, 'ALREADY_CLAIMED');
  }

  const nowIso = new Date().toISOString();
  const updated = {
    ...target,
    status: 'claimed',
    claimedBy: {
      id: ngoUser?.id || 'usr-ngo-01',
      name: ngoUser?.organizationName || 'Asha Annadaan Foundation',
      contactPerson: ngoUser?.name || 'Rohan Deshmukh',
      phone: ngoUser?.phone || '+91 98201 11223',
      pickupWindow: 'Today, within 90 minutes (Demo)',
    },
    timeline: target.timeline.map((step) => {
      if (step.step === 'claimed') {
        return {
          ...step,
          completed: true,
          time: nowIso,
          note: `Claimed by ${ngoUser?.organizationName || 'Demo NGO'}`,
        };
      }
      if (step.step === 'scheduled') {
        return {
          ...step,
          completed: true,
          time: nowIso,
          note: 'Demo pickup window reserved',
        };
      }
      return step;
    }),
  };

  donationStore = donationStore.map((d, i) => (i === index ? updated : d));
  return createApiResponse(updated, 'Donation claimed in demo mode.');
}

export async function advanceDonationStatus(donationId, nextStatus) {
  if (!USE_MOCK_API) {
    const backendStatus = nextStatus === 'picked_up' ? 'in_transit' : nextStatus;
    const res = await apiRequest(`/donations/${donationId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: backendStatus }),
    });
    return createApiResponse(mapBackendDonationToUi(res.data), 'Status updated.');
  }

  await delay(350);
  const index = donationStore.findIndex((d) => d.id === donationId);
  if (index === -1) throw new ApiError('Donation not found.', 404);

  const nowIso = new Date().toISOString();
  const target = donationStore[index];
  const updated = {
    ...target,
    status: nextStatus,
    timeline: target.timeline.map((step) => {
      if (nextStatus === 'picked_up' && step.step === 'collected') {
        return { ...step, completed: true, time: nowIso, note: 'Marked collected (demo)' };
      }
      if (nextStatus === 'completed' && (step.step === 'collected' || step.step === 'completed')) {
        return { ...step, completed: true, time: step.time || nowIso, note: 'Completed in demo mode' };
      }
      return step;
    }),
  };

  donationStore = donationStore.map((d, i) => (i === index ? updated : d));
  return createApiResponse(updated, 'Status updated in demo mode.');
}
