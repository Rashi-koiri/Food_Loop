/**
 * DEMO / ILLUSTRATIVE analytics and AI insight datasets.
 * Clearly labelled as sample/demo data in all UI views.
 */

export const LANDING_IMPACT_STATS = [
  { id: 'rescued', label: 'Food Rescued', value: '12,480 kg', subtext: 'Demo community total' },
  { id: 'meals', label: 'Meals Supported', value: '31,200+', subtext: 'Illustrative estimate' },
  { id: 'donors', label: 'Active Donors', value: '184', subtext: 'Sample partner kitchens' },
  { id: 'ngos', label: 'NGO Partners', value: '62', subtext: 'Demo verified network' },
];

export const WEEKLY_DONOR_ACTIVITY = [
  { day: 'Mon', kg: 42, meals: 105 },
  { day: 'Tue', kg: 58, meals: 145 },
  { day: 'Wed', kg: 35, meals: 88 },
  { day: 'Thu', kg: 74, meals: 185 },
  { day: 'Fri', kg: 92, meals: 230 },
  { day: 'Sat', kg: 110, meals: 275 },
  { day: 'Sun', kg: 68, meals: 170 },
];

export const NGO_AVAILABILITY_CHART = [
  { slot: '8 AM', available: 14, claimed: 9 },
  { slot: '12 PM', available: 28, claimed: 21 },
  { slot: '3 PM', available: 34, claimed: 26 },
  { slot: '6 PM', available: 42, claimed: 31 },
  { slot: '9 PM', available: 26, claimed: 20 },
];

export const FOOD_WASTE_TRENDS = [
  { month: 'Jul', rescuedKg: 1120, wastedKg: 340 },
  { month: 'Aug', rescuedKg: 1380, wastedKg: 295 },
  { month: 'Sep', rescuedKg: 1640, wastedKg: 250 },
  { month: 'Oct', rescuedKg: 1980, wastedKg: 210 },
  { month: 'Nov', rescuedKg: 2290, wastedKg: 185 },
  { month: 'Dec', rescuedKg: 2610, wastedKg: 140 },
];

export const CATEGORY_DISTRIBUTION = [
  { name: 'Cooked Meals', value: 44, color: '#164B35' },
  { name: 'Bakery & Bread', value: 19, color: '#2E7650' },
  { name: 'Fresh Produce', value: 21, color: '#8ABF69' },
  { name: 'Packaged Food', value: 11, color: '#B7D69F' },
  { name: 'Dairy & Others', value: 5, color: '#D6E4CC' },
];

export const REDISTRIBUTION_PERFORMANCE = [
  { week: 'W1', onTimeRate: 88, avgPickupMin: 46 },
  { week: 'W2', onTimeRate: 91, avgPickupMin: 42 },
  { week: 'W3', onTimeRate: 89, avgPickupMin: 44 },
  { week: 'W4', onTimeRate: 94, avgPickupMin: 37 },
  { week: 'W5', onTimeRate: 96, avgPickupMin: 34 },
  { week: 'W6', onTimeRate: 95, avgPickupMin: 35 },
];

export const AI_SAMPLE_INSIGHTS = [
  {
    id: 'ins-1',
    title: 'Weekend Surplus Spike Forecast',
    category: 'Demand Forecasting',
    confidence: 'Illustrative · High',
    summary:
      'Sample trend data suggests Friday–Sunday cooked meal donations rise by 38% across Indiranagar and Koramangala banquet zones. Scheduling 2 extra pickup vans can reduce expiry risk.',
    action: 'Pre-assign evening volunteers for Fri–Sun windows.',
  },
  {
    id: 'ins-2',
    title: 'Optimal NGO Proximity Pairing',
    category: 'Matching Efficiency',
    confidence: 'Illustrative · Medium',
    summary:
      'Pairing bakery surplus under 5 kg with NGOs within 3 km shortened average pickup times from 46 min to 34 min in this demo dataset.',
    action: 'Prioritize hyper-local alerts for items expiring within 4 hours.',
  },
  {
    id: 'ins-3',
    title: 'Morning Breakfast Surplus Opportunity',
    category: 'Category Insight',
    confidence: 'Illustrative · High',
    summary:
      'South Indian breakfast trays show the fastest claim rate (under 18 minutes median) when listed before 9:30 AM. Prompting corporate cafeterias earlier could recover more meals.',
    action: 'Send gentle reminder to partner kitchens at 9:00 AM.',
  },
  {
    id: 'ins-4',
    title: 'Estimated Carbon Diversion',
    category: 'Sustainability',
    confidence: 'Illustrative · Demo Model',
    summary:
      'Based on standard food-waste emission factors (demo calculation), rescuing 2,610 kg/month avoids approximately 6.5 tonnes of CO₂e emissions.',
    action: 'Include monthly sustainability certificates in donor reports.',
  },
];

export const TESTIMONIALS = [
  {
    id: 't1',
    quote:
      'Listing evening buffet surplus now takes less than two minutes. Knowing our food reaches nearby shelters instead of landfills has transformed our kitchen culture.',
    author: 'Ananya Sharma',
    role: 'Operations Manager, Saffron Courtyard Kitchen',
    badge: 'Sample Donor Testimonial',
  },
  {
    id: 't2',
    quote:
      'The map view and clear pickup windows help our volunteer vans plan routes efficiently. We can support more families every week with fresher meals.',
    author: 'Rohan Deshmukh',
    role: 'Coordinator, Asha Annadaan Foundation',
    badge: 'Sample NGO Testimonial',
  },
  {
    id: 't3',
    quote:
      'Transparent tracking from submission to shelter delivery gives our corporate catering team the accountability reports we need for sustainability goals.',
    author: 'Vikram Patel',
    role: 'Director, Grand Heritage Banquets',
    badge: 'Sample Donor Testimonial',
  },
];

export const ADMIN_PLATFORM_ACTIVITY = [
  { month: 'Jul', donors: 62, ngos: 24, donations: 190 },
  { month: 'Aug', donors: 84, ngos: 31, donations: 255 },
  { month: 'Sep', donors: 108, ngos: 38, donations: 318 },
  { month: 'Oct', donors: 136, ngos: 45, donations: 412 },
  { month: 'Nov', donors: 160, ngos: 54, donations: 486 },
  { month: 'Dec', donors: 184, ngos: 62, donations: 540 },
];
