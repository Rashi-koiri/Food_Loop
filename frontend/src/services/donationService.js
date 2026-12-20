import { INITIAL_DONATIONS } from '../data/mockDonations';
import { calculateDistanceKm, isValidCoords } from '../utils/mapUtils';
import { ApiError, createApiResponse, delay } from './api';

/**
 * In-memory mock store for donations during the current browser session.
 * All changes are clearly marked as local demo actions (not persisted to a backend).
 */
let donationStore = INITIAL_DONATIONS.map((item) => ({
  ...item,
  timeline: item.timeline.map((t) => ({ ...t })),
}));

export async function fetchDonations(filters = {}) {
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
  await delay(200);
  const found = donationStore.find((d) => d.id === id);
  if (!found) {
    throw new ApiError('Donation not found.', 404, 'NOT_FOUND');
  }
  return createApiResponse(found);
}

export async function createDonation(payload, currentUser) {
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
