import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { RoleBadge } from '@/components/RoleBadge';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { coursesApi, getApiErrorMessage, studentsApi, systemApi } from '@/services/api';
import type { Course, Student, SystemInfo } from '@/types';

export default function DashboardScreen() {
  const { token, user, isAdmin, isTeacher, isStudent, isStaff } = useAuth();
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [courses, setCourses] = useState<Course[]>([]);
  const [totalCourses, setTotalCourses] = useState(0);
  const [myStudent, setMyStudent] = useState<Student | null>(null);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setError(null);
    try {
      if (isAdmin) {
        const [studentRes, courseRes, sysRes] = await Promise.all([
          studentsApi.list({ limit: 5 }),
          coursesApi.list({ limit: 5 }),
          systemApi.getInfo(),
        ]);
        setStudents(studentRes.items);
        setTotalStudents(studentRes.total);
        setCourses(courseRes.items);
        setTotalCourses(courseRes.total);
        setSystemInfo(sysRes);
        setMyStudent(null);
      } else if (isTeacher) {
        const [studentRes, courseRes] = await Promise.all([
          studentsApi.list({ limit: 5 }),
          coursesApi.list({ assigned_to_me: true, limit: 5 }),
        ]);
        setStudents(studentRes.items);
        setTotalStudents(studentRes.total);
        setCourses(courseRes.items);
        setTotalCourses(courseRes.total);
        setSystemInfo(null);
        setMyStudent(null);
      } else {
        const [courseRes, profileRes] = await Promise.all([
          coursesApi.list({ limit: 5 }),
          studentsApi.getMe().catch(() => null),
        ]);
        setCourses(courseRes.items);
        setTotalCourses(courseRes.total);
        setMyStudent(profileRes);
        setStudents([]);
        setTotalStudents(0);
        setSystemInfo(null);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load dashboard summary.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin, isTeacher, token]);

  useFocusEffect(
    useCallback(() => {
      void loadOverview();
    }, [loadOverview])
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const totalCredits = (myStudent?.courses || []).reduce((sum, c) => sum + c.credits, 0);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            void loadOverview();
          }}
        />
      }>
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>{user?.full_name || 'User'}</Text>
          </View>
          {user ? <RoleBadge role={user.role} /> : null}
        </View>
        <Text style={styles.heroSub}>
          {isAdmin
            ? 'Administrator portal: manage users, teachers, students, courses, and system health.'
            : isTeacher
              ? 'Teacher portal: manage students and enrollments in your assigned courses.'
              : 'Student portal: view your academic profile, enrolled courses, and course catalog.'}
        </Text>
      </View>

      {error ? <Text style={styles.errorBox}>{error}</Text> : null}

      {/* Role-specific KPI stats */}
      {isAdmin && systemInfo ? (
        <View style={styles.statsRow}>
          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/(tabs)/students')}>
            <Ionicons name="people" size={22} color={Colors.primary} />
            <Text style={styles.statValue}>{systemInfo.total_student_records}</Text>
            <Text style={styles.statLabel}>Students</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/(tabs)/courses')}>
            <Ionicons name="book" size={22} color={Colors.secondary} />
            <Text style={styles.statValue}>{systemInfo.total_courses}</Text>
            <Text style={styles.statLabel}>Courses</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/users')}>
            <Ionicons name="person-add" size={22} color={Colors.warning} />
            <Text style={styles.statValue}>{systemInfo.total_users}</Text>
            <Text style={styles.statLabel}>Users</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {isTeacher ? (
        <View style={styles.statsRow}>
          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/(tabs)/students')}>
            <Ionicons name="people" size={22} color={Colors.primary} />
            <Text style={styles.statValue}>{totalStudents}</Text>
            <Text style={styles.statLabel}>Assigned Students</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/(tabs)/courses')}>
            <Ionicons name="book" size={22} color={Colors.secondary} />
            <Text style={styles.statValue}>{totalCourses}</Text>
            <Text style={styles.statLabel}>My Courses</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {isStudent ? (
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="ribbon" size={22} color={Colors.primary} />
            <Text style={styles.statValue}>{myStudent?.courses.length ?? 0}</Text>
            <Text style={styles.statLabel}>Enrolled</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="layers" size={22} color={Colors.secondary} />
            <Text style={styles.statValue}>{totalCredits}</Text>
            <Text style={styles.statLabel}>Credits</Text>
          </View>
          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/(tabs)/courses')}>
            <Ionicons name="book" size={22} color={Colors.warning} />
            <Text style={styles.statValue}>{totalCourses}</Text>
            <Text style={styles.statLabel}>Catalog</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.quickGrid}>
        {isAdmin ? (
          <TouchableOpacity style={styles.quickBtn} onPress={() => router.push('/student/create')}>
            <Ionicons name="person-add-outline" size={20} color={Colors.primary} />
            <Text style={styles.quickText}>Add Student</Text>
          </TouchableOpacity>
        ) : null}
        {isStaff ? (
          <TouchableOpacity style={styles.quickBtn} onPress={() => router.push('/course/enroll')}>
            <Ionicons name="git-branch-outline" size={20} color={Colors.secondary} />
            <Text style={styles.quickText}>Enrollments</Text>
          </TouchableOpacity>
        ) : null}
        {isAdmin ? (
          <TouchableOpacity style={styles.quickBtn} onPress={() => router.push('/users')}>
            <Ionicons name="shield-outline" size={20} color={Colors.warning} />
            <Text style={styles.quickText}>Users & Teachers</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity style={styles.quickBtn} onPress={() => router.push('/settings')}>
          <Ionicons name="settings-outline" size={20} color={Colors.text} />
          <Text style={styles.quickText}>Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Student Personal Portal Section */}
      {isStudent ? (
        <View style={{ marginTop: 18 }}>
          <Text style={styles.sectionTitle}>My Academic Profile</Text>
          {myStudent ? (
            <View style={styles.itemCardColumn}>
              <Text style={styles.itemTitle}>
                {myStudent.first_name} {myStudent.last_name} ({myStudent.registration_number})
              </Text>
              <Text style={styles.itemSub}>
                {myStudent.department} · {myStudent.academic_year}
              </Text>
              <Text style={[styles.itemSub, { marginTop: 6 }]}>
                Enrolled Courses ({myStudent.courses.length}):
              </Text>
              {myStudent.courses.length === 0 ? (
                <Text style={styles.emptyText}>You are not enrolled in any courses yet.</Text>
              ) : (
                myStudent.courses.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={styles.subCourseRow}
                    onPress={() =>
                      router.push({ pathname: '/course/[id]', params: { id: String(c.id) } })
                    }>
                    <Text style={styles.subCourseTitle}>
                      {c.course_code} · {c.title}
                    </Text>
                    <Text style={styles.itemSub}>{c.credits} Credits</Text>
                  </TouchableOpacity>
                ))
              )}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                Your account does not have a linked student record yet. Ask an administrator to register your student profile with {user?.email}.
              </Text>
            </View>
          )}
        </View>
      ) : null}

      {/* Staff Recent Students */}
      {isStaff ? (
        <>
          <View style={[styles.sectionHeader, { marginTop: 18 }]}>
            <Text style={styles.sectionTitle}>
              {isTeacher ? 'Assigned Students' : 'Recent Students'}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/students')}>
              <Text style={styles.seeAll}>View all</Text>
            </TouchableOpacity>
          </View>

          {students.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                {isTeacher
                  ? 'No students are enrolled in your assigned courses yet.'
                  : 'No students registered yet.'}
              </Text>
            </View>
          ) : (
            students.map((student) => (
              <TouchableOpacity
                key={student.id}
                style={styles.itemCard}
                onPress={() =>
                  router.push({ pathname: '/student/[id]', params: { id: String(student.id) } })
                }>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>
                    {student.first_name} {student.last_name}
                  </Text>
                  <Text style={styles.itemSub}>
                    {student.registration_number} · {student.department}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            ))
          )}
        </>
      ) : null}

      {/* Courses Section */}
      <View style={[styles.sectionHeader, { marginTop: 18 }]}>
        <Text style={styles.sectionTitle}>
          {isTeacher ? 'My Assigned Courses' : 'Active Courses'}
        </Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/courses')}>
          <Text style={styles.seeAll}>View all</Text>
        </TouchableOpacity>
      </View>

      {courses.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            {isTeacher ? 'No courses assigned to you yet.' : 'No courses created yet.'}
          </Text>
        </View>
      ) : (
        courses.map((course) => (
          <TouchableOpacity
            key={course.id}
            style={styles.itemCard}
            onPress={() =>
              router.push({ pathname: '/course/[id]', params: { id: String(course.id) } })
            }>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>
                {course.course_code} · {course.title}
              </Text>
              <Text style={styles.itemSub}>
                {course.department} · {course.credits} Credits
                {course.instructor ? ` · ${course.instructor}` : ''}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  heroCard: {
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  greeting: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  heroSub: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  errorBox: {
    backgroundColor: Colors.dangerLight,
    color: Colors.danger,
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
    fontSize: 13,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 6,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  quickText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
  emptyCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  itemCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemCardColumn: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 8,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  itemSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 3,
  },
  subCourseRow: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: 8,
  },
  subCourseTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
});
