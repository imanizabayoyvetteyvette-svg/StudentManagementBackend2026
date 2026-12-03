import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import {
  authApi,
  initializeApiBaseUrl,
  registerUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
} from '@/services/api';
import type { User, UserRole } from '@/types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAdmin: boolean;
  isTeacher: boolean;
  isStudent: boolean;
  isStaff: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (
    fullName: string,
    email: string,
    password: string,
    role?: UserRole
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({} as AuthContextValue);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const handleUnauthorized = useCallback(async () => {
    await logout();
    setSessionNotice('Your session has expired or is invalid. Please sign in again.');
  }, [logout]);

  const refreshUser = useCallback(async () => {
    const storedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      setToken(null);
      setUser(null);
      return;
    }
    setToken(storedToken);
    const me = await authApi.me();
    setUser(me);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(handleUnauthorized);
    return () => {
      registerUnauthorizedHandler(null);
    };
  }, [handleUnauthorized]);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        await initializeApiBaseUrl();
        await refreshUser();
      } catch {
        await logout();
      } finally {
        setIsLoading(false);
      }
    };
    void restoreSession();
  }, [logout, refreshUser]);

  const login = async (email: string, password: string) => {
    setSessionNotice(null);
    const res = await authApi.login(email.trim().toLowerCase(), password);
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  };

  const register = async (
    fullName: string,
    email: string,
    password: string,
    role: UserRole = 'student'
  ) => {
    setSessionNotice(null);
    const res = await authApi.register(fullName.trim(), email.trim().toLowerCase(), password, role);
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  };

  const role = user?.role;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAdmin: role === 'admin',
        isTeacher: role === 'teacher',
        isStudent: role === 'student',
        isStaff: role === 'admin' || role === 'teacher',
        sessionNotice,
        clearSessionNotice,
        login,
        register,
        logout,
        refreshUser,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
