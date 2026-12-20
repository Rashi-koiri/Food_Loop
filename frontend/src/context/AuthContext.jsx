import { createContext, useCallback, useEffect, useState } from 'react';
import { getStoredSession, loginMock, logoutMock, registerMock } from '../services/authService';

export const AuthContext = createContext(null);

export function getDashboardPathForRole(role) {
  switch (role) {
    case 'ngo':
      return '/ngo/dashboard';
    case 'admin':
      return '/admin/dashboard';
    case 'donor':
    default:
      return '/donor/dashboard';
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const existing = getStoredSession();
    setUser(existing);
    setLoading(false);
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await loginMock(credentials);
    setUser(res.data);
    return res.data;
  }, []);

  const register = useCallback(async (formValues) => {
    const res = await registerMock(formValues);
    setUser(res.data);
    return res.data;
  }, []);

  const logout = useCallback(async () => {
    await logoutMock();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading,
        login,
        register,
        logout,
        getDashboardPathForRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
