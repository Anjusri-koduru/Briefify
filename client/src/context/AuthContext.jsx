import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [systemStatus, setSystemStatus] = useState({
    checked: false,
    backendReachable: true,
    databaseConnected: true,
    databaseMessage: '',
    geminiConfigured: false,
    aiMode: 'rule-based',
  });

  const refreshSystemStatus = useCallback(async () => {
    try {
      const health = await authService.checkHealth();
      setSystemStatus({
        checked: true,
        backendReachable: true,
        databaseConnected: Boolean(health.database?.connected),
        databaseMessage: health.database?.message || '',
        geminiConfigured: Boolean(health.ai?.geminiConfigured),
        aiMode: health.ai?.mode || 'rule-based',
        aiModel: health.ai?.model || null,
      });
      return health;
    } catch {
      setSystemStatus({
        checked: true,
        backendReachable: false,
        databaseConnected: false,
        databaseMessage: 'Backend server is not reachable on http://localhost:5000.',
        geminiConfigured: false,
        aiMode: 'rule-based',
      });
      return null;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('briefify_token');
    setUser(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    async function init() {
      await refreshSystemStatus();
      const token = localStorage.getItem('briefify_token');
      if (token) {
        try {
          const me = await authService.getMe();
          if (mounted) setUser(me);
        } catch (err) {
          if (err.status === 401) {
            localStorage.removeItem('briefify_token');
          }
          if (mounted) setUser(null);
        }
      }
      if (mounted) setLoading(false);
    }
    init();

    const onUnauthorized = () => {
      if (mounted) setUser(null);
    };
    window.addEventListener('briefify:unauthorized', onUnauthorized);
    return () => {
      mounted = false;
      window.removeEventListener('briefify:unauthorized', onUnauthorized);
    };
  }, [refreshSystemStatus]);

  const login = async (credentials) => {
    const { token, user: loggedInUser } = await authService.login(credentials);
    localStorage.setItem('briefify_token', token);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const register = async (payload) => {
    const { token, user: newUser } = await authService.register(payload);
    localStorage.setItem('briefify_token', token);
    setUser(newUser);
    return newUser;
  };

  const updateUser = (updated) => setUser(updated);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        systemStatus,
        refreshSystemStatus,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
