/**
 * Formatting helpers for FoodLoop (Indian locale conventions).
 */

export function formatINR(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export function formatNumber(value) {
  if (value == null || Number.isNaN(Number(value))) return '0';
  return new Intl.NumberFormat('en-IN').format(Number(value));
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeHours(dateString) {
  if (!dateString) return '—';
  const target = new Date(dateString).getTime();
  if (Number.isNaN(target)) return dateString;
  const diffMs = target - Date.now();
  const diffMins = Math.round(diffMs / 60000);
  if (diffMins < -60) {
    const hrs = Math.abs(Math.round(diffMins / 60));
    return `${hrs}h ago`;
  }
  if (diffMins < 0) return `${Math.abs(diffMins)}m ago`;
  if (diffMins < 60) return `In ${diffMins} mins`;
  const hrs = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  return mins > 0 ? `In ${hrs}h ${mins}m` : `In ${hrs}h`;
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'FL';
}

export function slugify(text = '') {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
