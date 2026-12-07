import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import {
  authApi,
  initializeApiBaseUrl,
  setUnauthorizedListener,
} from '@/services/api';
import {
  clearAccessToken,
  getAccessToken,
  saveAccessToken,
} from '@/services/tokenStorage';
import type { User, UserRole } from '@/types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAdmin: boolean;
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

  const logout = useCallback(async () => {
    await clearAccessToken();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = await getAccessToken();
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
    setUnauthorizedListener(() => {
      void logout();
    });
    return () => setUnauthorizedListener(null);
  }, [logout]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        await initializeApiBaseUrl();
        await refreshUser();
      } catch {
        await logout();
      } finally {
        setIsLoading(false);
      }
    };
    void bootstrap();
  }, [logout, refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await authApi.login(email.trim().toLowerCase(), password);
    await saveAccessToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  };

  const register = async (
    fullName: string,
    email: string,
    password: string,
    role: UserRole = 'student'
  ) => {
    const res = await authApi.register(
      fullName.trim(),
      email.trim().toLowerCase(),
      password,
      role
    );
    await saveAccessToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAdmin: user?.role === 'admin',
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
