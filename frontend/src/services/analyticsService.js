import {
  ADMIN_PLATFORM_ACTIVITY,
  AI_SAMPLE_INSIGHTS,
  CATEGORY_DISTRIBUTION,
  FOOD_WASTE_TRENDS,
  NGO_AVAILABILITY_CHART,
  REDISTRIBUTION_PERFORMANCE,
  WEEKLY_DONOR_ACTIVITY,
} from '../data/mockAnalytics';
import { createApiResponse, delay } from './api';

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
