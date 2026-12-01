import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { isAxiosError } from 'axios';

import type {
  Course,
  CoursePayload,
  PaginatedResponse,
  Student,
  StudentPayload,
  TokenResponse,
  User,
  UserRole,
} from '@/types';

export const TOKEN_STORAGE_KEY = 'smb_access_token';

const resolveBaseUrl = (): string => {
  const raw = process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
  const trimmed = raw.replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

export const API_BASE_URL = resolveBaseUrl();

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore storage read failures
    }
    return config;
  },
  (error) => Promise.reject(error)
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
        if (typeof item === 'object' && item !== null && 'msg' in item) {
          return typeof item.msg === 'string' ? item.msg : null;
        }
        return null;
      })
      .filter((msg): msg is string => Boolean(msg));
    if (messages.length > 0) {
      return messages.join('; ');
    }
  }
  if (!error.response) {
    return `Cannot reach backend at ${API_BASE_URL}. Ensure the FastAPI server is running.`;
  }
  return fallback;
}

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
  getById: async (id: number): Promise<Student> => {
    const res = await api.get<Student>(`/students/${id}`);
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
