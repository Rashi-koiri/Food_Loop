import {
  ADMIN_PLATFORM_ACTIVITY,
  AI_SAMPLE_INSIGHTS,
  CATEGORY_DISTRIBUTION,
  FOOD_WASTE_TRENDS,
  NGO_AVAILABILITY_CHART,
  REDISTRIBUTION_PERFORMANCE,
  WEEKLY_DONOR_ACTIVITY,
} from '../data/mockAnalytics';
import { apiRequest, createApiResponse, delay, USE_MOCK_API } from './api';

export async function fetchDonorAnalytics() {
  await delay(260);
  return createApiResponse({
    weeklyActivity: WEEKLY_DONOR_ACTIVITY,
    categoryDistribution: CATEGORY_DISTRIBUTION,
  });
}

export async function fetchNgoAnalytics() {
  await delay(260);
  return createApiResponse({
    availabilityBySlot: NGO_AVAILABILITY_CHART,
  });
}

export async function fetchAiInsights() {
  await delay(350);
  return createApiResponse({
    foodWasteTrends: FOOD_WASTE_TRENDS,
    categoryDistribution: CATEGORY_DISTRIBUTION,
    performance: REDISTRIBUTION_PERFORMANCE,
    insights: AI_SAMPLE_INSIGHTS,
  });
}

export async function fetchAdminAnalytics() {
  await delay(300);
  return createApiResponse({
    platformActivity: ADMIN_PLATFORM_ACTIVITY,
    categoryDistribution: CATEGORY_DISTRIBUTION,
  });
}

export async function predictUrgency(payload) {
  if (!USE_MOCK_API) {
    return apiRequest('/api/ml/predict-urgency', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  await delay(250);
  const hrs = Number(payload.hours_until_expiry) || 12;
  const urgency_level = hrs <= 6 ? 'high' : hrs <= 24 ? 'medium' : 'low';
  const probabilities =
    urgency_level === 'high'
      ? { high: 0.84, medium: 0.13, low: 0.03 }
      : urgency_level === 'medium'
        ? { high: 0.16, medium: 0.71, low: 0.13 }
        : { high: 0.04, medium: 0.18, low: 0.78 };

  return createApiResponse({
    urgency_level,
    probabilities,
    model_loaded: false,
  });
}
