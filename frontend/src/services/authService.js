import { MOCK_USERS } from '../data/mockUsers';
import {
  ApiError,
  apiRequest,
  clearAuthToken,
  createApiResponse,
  delay,
  setAuthToken,
  USE_MOCK_API,
} from './api';

const SESSION_KEY = 'foodloop_demo_session_v1';

/**
 * Mock authentication service.
 * IMPORTANT: Never stores passwords or secrets in localStorage.
 * Persists only non-sensitive demo profile metadata for UX continuity.
 */

function stripSensitiveFields(user) {
  const { id, name, email, phone, role, organizationName, address, city, verified, status, joinedAt, registrationId } = user;
  return { id, name, email, phone, role, organizationName, address, city, verified, status, joinedAt, registrationId };
}

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.id || !parsed?.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(user) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(stripSensitiveFields(user)));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function clearSession() {
  clearAuthToken();
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

function normalizeUserFromBackend(u) {
  if (!u) return u;
  return {
    ...u,
    role: (u.role || 'donor').toLowerCase(),
    organizationName: u.organization_name || u.organizationName || '',
    verified: Boolean(u.is_verified ?? u.verified ?? true),
    status: (u.status || 'active').toLowerCase(),
    joinedAt: u.created_at ? String(u.created_at).slice(0, 10) : u.joinedAt || '',
  };
}

export async function loginMock({ email, password }) {
  if (!USE_MOCK_API) {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const { access_token, user } = res.data;
    setAuthToken(access_token);
    const safeUser = stripSensitiveFields(normalizeUserFromBackend(user));
    saveSession(safeUser);
    return createApiResponse(safeUser, 'Signed in successfully.');
  }

  await delay(550);

  if (!email || !password) {
    throw new ApiError('Email and password are required.', 400, 'VALIDATION_ERROR');
  }

  const normalized = email.trim().toLowerCase();
  const matched = MOCK_USERS.find((u) => u.email.toLowerCase() === normalized);

  if (!matched) {
    // Allow graceful demo login with a clear fallback if someone uses a custom email
    if (password.length < 6) {
      throw new ApiError('Password must be at least 6 characters.', 401, 'INVALID_CREDENTIALS');
    }
    const inferredRole = normalized.includes('admin')
      ? 'admin'
      : normalized.includes('ngo')
        ? 'ngo'
        : 'donor';
    const guestUser = stripSensitiveFields({
      id: `usr-demo-${Date.now()}`,
      name: normalized.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      email: normalized,
      phone: '+91 98000 00000',
      role: inferredRole,
      organizationName: inferredRole === 'ngo' ? 'Community Hope NGO (Demo)' : 'Local Kitchen Partner (Demo)',
      address: 'Bengaluru, Karnataka',
      city: 'Bengaluru',
      verified: true,
      status: 'active',
      joinedAt: new Date().toISOString().slice(0, 10),
    });
    saveSession(guestUser);
    return createApiResponse(guestUser, 'Signed in to demo session.');
  }

  const safeUser = stripSensitiveFields(matched);
  saveSession(safeUser);
  return createApiResponse(safeUser, 'Signed in to demo session.');
}

export async function registerMock(formValues) {
  if (!USE_MOCK_API) {
    const addr = formValues.address?.trim() || '';
    await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: formValues.fullName.trim(),
        email: formValues.email.trim(),
        password: formValues.password,
        phone: formValues.phone?.trim() || '0000000000',
        role: (formValues.role || 'donor').toUpperCase(),
        address: addr.length >= 6 ? addr : `${addr} City`.trim(),
        organization_name: formValues.organizationName?.trim() || null,
        registration_number: formValues.registrationNumber?.trim() || null,
      }),
    });
    // Automatically log in to obtain JWT access_token
    const loginRes = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: formValues.email.trim(),
        password: formValues.password,
      }),
    });
    const { access_token, user } = loginRes.data;
    setAuthToken(access_token);
    const safeUser = stripSensitiveFields(normalizeUserFromBackend(user));
    saveSession(safeUser);
    return createApiResponse(safeUser, 'Account created successfully.');
  }

  await delay(650);

  const normalizedEmail = formValues.email.trim().toLowerCase();
  const existing = MOCK_USERS.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (existing) {
    throw new ApiError('A demo account with this email already exists. Please sign in instead.', 409, 'EMAIL_EXISTS');
  }

  const newUser = stripSensitiveFields({
    id: `usr-${formValues.role}-${Date.now()}`,
    name: formValues.fullName.trim(),
    email: normalizedEmail,
    phone: formValues.phone.trim(),
    role: formValues.role,
    organizationName:
      formValues.role === 'ngo'
        ? formValues.organizationName.trim()
        : formValues.organizationName?.trim() || `${formValues.fullName.trim()} Kitchen`,
    address: formValues.address.trim(),
    city: 'Bengaluru',
    verified: formValues.role === 'donor',
    status: formValues.role === 'ngo' ? 'pending_verification' : 'active',
    joinedAt: new Date().toISOString().slice(0, 10),
  });

  saveSession(newUser);
  return createApiResponse(newUser, 'Demo account created locally.');
}

export async function logoutMock() {
  await delay(200);
  clearSession();
  return createApiResponse(true, 'Signed out successfully.');
}
