/**
 * Centralized API configuration for FoodLoop.
 *
 * Future FastAPI backend integration:
 * Set VITE_API_BASE_URL in `.env` and set VITE_USE_MOCK_API=false.
 * No backend URLs are hardcoded in components.
 */

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export const USE_MOCK_API =
  import.meta.env.VITE_USE_MOCK_API !== 'false' || !API_BASE_URL;

const TOKEN_KEY = 'foodloop_access_token_v1';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore
  }
}

export const delay = (ms = 450) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export function createApiResponse(data, message = 'OK') {
  return {
    success: true,
    data,
    message,
    isDemo: USE_MOCK_API,
    timestamp: new Date().toISOString(),
  };
}

export class ApiError extends Error {
  constructor(message, status = 400, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Shared HTTP client placeholder for future FastAPI integration.
 * Components should NEVER call fetch() directly — always go through services/.
 */
export async function apiRequest(path, options = {}) {
  if (!API_BASE_URL) {
    throw new ApiError(
      'Backend API URL is not configured. Running in local demo mode.',
      503,
      'MOCK_MODE_ACTIVE'
    );
  }

  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const token = getAuthToken();
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errMsg =
      (Array.isArray(payload?.detail) ? payload.detail[0]?.msg : payload?.detail) ||
      payload?.message ||
      'Request failed. Please try again.';
    throw new ApiError(errMsg, response.status);
  }

  const unwrapped =
    payload && typeof payload === 'object' && 'data' in payload && 'success' in payload
      ? payload.data
      : payload;
  return createApiResponse(unwrapped, payload?.message || 'OK');
}
