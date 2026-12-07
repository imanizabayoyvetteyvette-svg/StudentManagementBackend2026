import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { isAxiosError } from 'axios';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import {
  API_URL_OVERRIDE_KEY,
  clearAccessToken,
  getAccessToken,
} from '@/services/tokenStorage';
import type {
  Course,
  CoursePayload,
  CourseSummary,
  HealthStatus,
  PaginatedResponse,
  Student,
  StudentPayload,
  TokenResponse,
  User,
  UserCreatePayload,
  UserRole,
  UserUpdatePayload,
} from '@/types';

function normalizeApiUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

export function resolveDefaultApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
  let normalized = normalizeApiUrl(envUrl);

  const pointsToLoopback =
    normalized.includes('://127.0.0.1') || normalized.includes('://localhost');

  if (pointsToLoopback && Platform.OS !== 'web') {
    if (Platform.OS === 'android' && !Device.isDevice) {
      normalized = normalized
        .replace('://127.0.0.1', '://10.0.2.2')
        .replace('://localhost', '://10.0.2.2');
    } else if (Device.isDevice) {
      const hostUri = Constants.expoConfig?.hostUri;
      const lanHost = hostUri ? hostUri.split(':')[0] : '';
      if (lanHost && lanHost !== '127.0.0.1' && lanHost !== 'localhost') {
        normalized = normalized
          .replace('://127.0.0.1', `://${lanHost}`)
          .replace('://localhost', `://${lanHost}`);
      }
    }
  }

  return normalized;
}

export let API_BASE_URL = resolveDefaultApiBaseUrl();

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function initializeApiBaseUrl(): Promise<string> {
  try {
    const override = await AsyncStorage.getItem(API_URL_OVERRIDE_KEY);
    if (override && override.trim()) {
      API_BASE_URL = normalizeApiUrl(override);
      api.defaults.baseURL = API_BASE_URL;
      return API_BASE_URL;
    }
  } catch {
    // Ignore storage read error
  }
  API_BASE_URL = resolveDefaultApiBaseUrl();
  api.defaults.baseURL = API_BASE_URL;
  return API_BASE_URL;
}

export async function setCustomApiBaseUrl(customUrl: string | null): Promise<string> {
  if (!customUrl || !customUrl.trim()) {
    await AsyncStorage.removeItem(API_URL_OVERRIDE_KEY);
    API_BASE_URL = resolveDefaultApiBaseUrl();
  } else {
    API_BASE_URL = normalizeApiUrl(customUrl);
    await AsyncStorage.setItem(API_URL_OVERRIDE_KEY, API_BASE_URL);
  }
  api.defaults.baseURL = API_BASE_URL;
  return API_BASE_URL;
}

type UnauthorizedListener = () => void;
let unauthorizedListener: UnauthorizedListener | null = null;

export function setUnauthorizedListener(listener: UnauthorizedListener | null): void {
  unauthorizedListener = listener;
}

api.interceptors.request.use(
  async (config) => {
    try {
      const token = await getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore token lookup failure
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthAttempt =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');
      if (!isAuthAttempt) {
        await clearAccessToken();
        if (unauthorizedListener) {
          unauthorizedListener();
        }
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (!isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback;
  }

  const detail = error.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item: unknown) => {
        if (typeof item !== 'object' || item === null || !('msg' in item)) return null;
        return typeof item.msg === 'string' ? item.msg : null;
      })
      .filter((msg): msg is string => Boolean(msg));
    if (messages.length > 0) {
      return messages.join('; ');
    }
  }
  if (!error.response) {
    return `Cannot reach backend at ${API_BASE_URL}. Ensure FastAPI is running and check network settings.`;
  }
  return fallback;
}

export const systemApi = {
  health: async (): Promise<HealthStatus> => {
    const res = await api.get<HealthStatus>('/health');
    return res.data;
  },
};

export const authApi = {
  login: async (email: string, password: string): Promise<TokenResponse> => {
    const res = await api.post<TokenResponse>('/auth/login', { email, password });
    return res.data;
  },
  register: async (
    full_name: string,
    email: string,
    password: string,
    role: UserRole = 'student'
  ): Promise<TokenResponse> => {
    const res = await api.post<TokenResponse>('/auth/register', {
      full_name,
      email,
      password,
      role,
    });
    return res.data;
  },
  me: async (): Promise<User> => {
    const res = await api.get<User>('/auth/me');
    return res.data;
  },
};

export const usersApi = {
  list: async (params?: { skip?: number; limit?: number }): Promise<User[]> => {
    const res = await api.get<User[]>('/users/', { params });
    return res.data;
  },
  getById: async (id: number): Promise<User> => {
    const res = await api.get<User>(`/users/${id}`);
    return res.data;
  },
  create: async (payload: UserCreatePayload): Promise<User> => {
    const res = await api.post<User>('/users/', payload);
    return res.data;
  },
  update: async (id: number, payload: UserUpdatePayload): Promise<User> => {
    const res = await api.put<User>(`/users/${id}`, payload);
    return res.data;
  },
  remove: async (id: number): Promise<void> => {
    await api.delete(`/users/${id}`);
  },
};

export const studentsApi = {
  list: async (params?: {
    search?: string;
    department?: string;
    academic_year?: string;
    gender?: string;
    skip?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Student>> => {
    const res = await api.get<PaginatedResponse<Student>>('/students/', { params });
    return res.data;
  },
  getMe: async (): Promise<Student> => {
    const res = await api.get<Student>('/students/me');
    return res.data;
  },
  getById: async (id: number): Promise<Student> => {
    const res = await api.get<Student>(`/students/${id}`);
    return res.data;
  },
  getCourses: async (id: number): Promise<CourseSummary[]> => {
    const res = await api.get<CourseSummary[]>(`/students/${id}/courses`);
    return res.data;
  },
  create: async (payload: StudentPayload): Promise<Student> => {
    const res = await api.post<Student>('/students/', payload);
    return res.data;
  },
  update: async (id: number, payload: Partial<StudentPayload>): Promise<Student> => {
    const res = await api.put<Student>(`/students/${id}`, payload);
    return res.data;
  },
  remove: async (id: number): Promise<void> => {
    await api.delete(`/students/${id}`);
  },
};

export const coursesApi = {
  list: async (params?: {
    search?: string;
    department?: string;
    skip?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Course>> => {
    const res = await api.get<PaginatedResponse<Course>>('/courses/', { params });
    return res.data;
  },
  getById: async (id: number): Promise<Course> => {
    const res = await api.get<Course>(`/courses/${id}`);
    return res.data;
  },
  create: async (payload: CoursePayload): Promise<Course> => {
    const res = await api.post<Course>('/courses/', payload);
    return res.data;
  },
  update: async (id: number, payload: Partial<CoursePayload>): Promise<Course> => {
    const res = await api.put<Course>(`/courses/${id}`, payload);
    return res.data;
  },
  remove: async (id: number): Promise<void> => {
    await api.delete(`/courses/${id}`);
  },
  enrollStudent: async (courseId: number, studentId: number): Promise<Course> => {
    const res = await api.post<Course>(`/courses/${courseId}/enroll`, { student_id: studentId });
    return res.data;
  },
  removeStudent: async (courseId: number, studentId: number): Promise<Course> => {
    const res = await api.delete<Course>(`/courses/${courseId}/students/${studentId}`);
    return res.data;
  },
};
