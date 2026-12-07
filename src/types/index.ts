export type UserRole = 'admin' | 'teacher' | 'student';

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeacherSummary {
  id: number;
  full_name: string;
  email: string;
}

export interface UserCreatePayload {
  full_name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface UserUpdatePayload {
  full_name?: string;
  email?: string;
  role?: UserRole;
  is_active?: boolean;
  password?: string;
}

export interface UserSelfUpdatePayload {
  full_name?: string;
  current_password?: string;
  new_password?: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface CourseSummary {
  id: number;
  course_code: string;
  title: string;
  credits: number;
  department: string;
}

export interface StudentSummary {
  id: number;
  first_name: string;
  last_name: string;
  registration_number: string;
  email: string;
  department: string;
  academic_year: string;
}

export interface Student {
  id: number;
  first_name: string;
  last_name: string;
  registration_number: string;
  email: string;
  gender: 'Male' | 'Female' | 'Other' | string;
  date_of_birth: string;
  phone_number: string;
  address: string;
  department: string;
  academic_year: string;
  user_id?: number | null;
  created_at: string;
  updated_at: string;
  courses: CourseSummary[];
}

export interface StudentPayload {
  first_name: string;
  last_name: string;
  registration_number: string;
  email: string;
  gender: string;
  date_of_birth: string;
  phone_number: string;
  address: string;
  department: string;
  academic_year: string;
  user_id?: number | null;
}

export interface Course {
  id: number;
  course_code: string;
  title: string;
  description?: string | null;
  credits: number;
  department: string;
  instructor?: string | null;
  teacher_id?: number | null;
  teacher?: TeacherSummary | null;
  created_at: string;
  updated_at: string;
  students: StudentSummary[];
}

export interface CoursePayload {
  course_code: string;
  title: string;
  description?: string;
  credits: number;
  department: string;
  instructor?: string;
  teacher_id?: number | null;
}

export interface PaginatedResponse<T> {
  total: number;
  skip: number;
  limit: number;
  items: T[];
}

export interface HealthStatus {
  status: string;
  service: string;
  database: string;
  database_error?: string;
}

export interface SystemInfo {
  app_name: string;
  app_version: string;
  database_dialect: string;
  database_name: string;
  database_connected: boolean;
  total_users: number;
  total_admins: number;
  total_teachers: number;
  total_student_users: number;
  total_student_records: number;
  total_courses: number;
  total_enrollments: number;
}
