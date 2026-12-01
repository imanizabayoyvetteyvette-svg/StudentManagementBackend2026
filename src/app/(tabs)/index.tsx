import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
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
import { coursesApi, getApiErrorMessage, studentsApi } from '@/services/api';
import type { Course, Student } from '@/types';

export default function DashboardScreen() {
  const { user, isAdmin } = useAuth();
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [courses, setCourses] = useState<Course[]>([]);
  const [totalCourses, setTotalCourses] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setError(null);
    try {
      const [studentRes, courseRes] = await Promise.all([
        studentsApi.list({ limit: 5 }),
        coursesApi.list({ limit: 5 }),
      ]);
      setStudents(studentRes.items);
      setTotalStudents(studentRes.total);
      setCourses(courseRes.items);
      setTotalCourses(courseRes.total);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load dashboard summary.'));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadOverview();
    }, [loadOverview])
  );

  const uniqueDepartments = new Set([
    ...students.map((s) => s.department),
    ...courses.map((c) => c.department),
  ]).size;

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
            ? 'Administrator access: manage students, courses, and enrollments.'
            : 'Student portal: browse academic courses and student directory.'}
        </Text>
      </View>

      {error ? <Text style={styles.errorBox}>{error}</Text> : null}

      <View style={styles.statsRow}>
        <TouchableOpacity
          style={styles.statCard}
          onPress={() => router.push('/(tabs)/students')}>
          <Ionicons name="people" size={22} color={Colors.primary} />
          <Text style={styles.statValue}>{totalStudents}</Text>
          <Text style={styles.statLabel}>Students</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.statCard}
          onPress={() => router.push('/(tabs)/courses')}>
          <Ionicons name="book" size={22} color={Colors.secondary} />
          <Text style={styles.statValue}>{totalCourses}</Text>
          <Text style={styles.statLabel}>Courses</Text>
        </TouchableOpacity>

        <View style={styles.statCard}>
          <Ionicons name="business" size={22} color={Colors.warning} />
          <Text style={styles.statValue}>{uniqueDepartments}</Text>
          <Text style={styles.statLabel}>Departments</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Students</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/students')}>
          <Text style={styles.seeAll}>View all</Text>
        </TouchableOpacity>
      </View>

      {students.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No students registered yet.</Text>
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

      <View style={[styles.sectionHeader, { marginTop: 18 }]}>
        <Text style={styles.sectionTitle}>Active Courses</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/courses')}>
          <Text style={styles.seeAll}>View all</Text>
        </TouchableOpacity>
      </View>

      {courses.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No courses created yet.</Text>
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
                {course.department} · {course.credits} Credits · {course.students.length} enrolled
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
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 13,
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
});
