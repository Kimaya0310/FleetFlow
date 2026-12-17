import React, { createContext, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { authService } from '../services/authService';
import { USER_ROLES } from '../constants/status';
import { USE_MOCK_API } from '../api/axiosClient';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getCurrentUser());
  const [authLoading, setAuthLoading] = useState(false);

  const login = useCallback(async (email, password, role = USER_ROLES.ADMIN) => {
    setAuthLoading(true);
    try {
      const { user: loggedInUser } = await authService.login({ email, password, role });
      setUser(loggedInUser);
      toast.success(
        `Signed in as ${loggedInUser.role === USER_ROLES.ADMIN ? 'Admin Console' : 'Rider Partner'}`
      );
      return loggedInUser;
    } catch (err) {
      toast.error(err?.message || 'Authentication failed');
      throw err;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      toast('Session ended. Signed out safely.', { icon: '🔒' });
    }
  }, []);

  const switchRole = useCallback((nextRole) => {
    if (!USE_MOCK_API) return;
    setUser((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        role: nextRole,
        name: nextRole === USER_ROLES.ADMIN ? 'Vikram Sethi' : 'Arjun Mehta',
        title: nextRole === USER_ROLES.ADMIN ? 'Operations Lead' : 'Senior Fleet Partner',
      };
      localStorage.setItem('fleetflow_user', JSON.stringify(updated));
      return updated;
    });
    toast.success(`Switched to ${nextRole === USER_ROLES.ADMIN ? 'Admin Operations' : 'Rider'} view`);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        authLoading,
        login,
        logout,
        switchRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
