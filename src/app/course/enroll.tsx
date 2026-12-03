import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppInput } from '@/components/AppInput';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { coursesApi, getApiErrorMessage, studentsApi } from '@/services/api';
import type { Course, Student } from '@/types';

export default function CourseEnrollmentScreen() {
  const { isAdmin, isTeacher, isStaff } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyStudentId, setBusyStudentId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    if (!isStaff) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [courseRes, studentRes] = await Promise.all([
        coursesApi.list({ assigned_to_me: isTeacher ? true : undefined, limit: 100 }),
        studentsApi.list({ search: search.trim() || undefined, limit: 100 }),
      ]);
      setCourses(courseRes.items);
      setStudents(studentRes.items);
      setSelectedCourseId((prev) =>
        prev && courseRes.items.some((c) => c.id === prev)
          ? prev
          : courseRes.items[0]?.id ?? null
      );
    } catch (err) {
      setFeedback({ type: 'err', text: getApiErrorMessage(err, 'Unable to load enrollment data.') });
    } finally {
      setLoading(false);
    }
  }, [isStaff, isTeacher, search]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  if (!isStaff) {
    return (
      <View style={styles.center}>
        <Text style={styles.errBanner}>Only administrators and teachers can manage enrollments.</Text>
      </View>
    );
  }

  const selectedCourse = courses.find((c) => c.id === selectedCourseId) || null;
  const enrolledIds = new Set((selectedCourse?.students || []).map((s) => s.id));

  const toggleEnrollment = async (student: Student) => {
    if (!selectedCourse) return;
    setFeedback(null);
    setBusyStudentId(student.id);
    try {
      const updated = enrolledIds.has(student.id)
        ? await coursesApi.removeStudent(selectedCourse.id, student.id)
        : await coursesApi.enrollStudent(selectedCourse.id, student.id);
      setCourses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setFeedback({
        type: 'ok',
        text: enrolledIds.has(student.id)
          ? `Removed ${student.first_name} from ${selectedCourse.course_code}.`
          : `Enrolled ${student.first_name} in ${selectedCourse.course_code}.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: getApiErrorMessage(err, 'Enrollment update failed.') });
    } finally {
      setBusyStudentId(null);
    }
  };

  if (loading && courses.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {feedback ? (
        <Text style={feedback.type === 'ok' ? styles.okBanner : styles.errBanner}>
          {feedback.text}
        </Text>
      ) : null}

      <Text style={styles.sectionTitle}>1. Select Course</Text>
      {courses.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.muted}>
            {isAdmin
              ? 'Create a course first before enrolling students.'
              : 'No courses are assigned to your teacher account yet.'}
          </Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }}>
          {courses.map((c) => {
            const active = c.id === selectedCourseId;
            return (
              <TouchableOpacity
                key={c.id}
                style={[styles.courseChip, active && styles.courseChipActive]}
                onPress={() => setSelectedCourseId(c.id)}>
                <Text style={[styles.courseChipCode, active && styles.courseChipTextActive]}>
                  {c.course_code}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.courseChipTitle, active && styles.courseChipTextActive]}>
                  {c.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {selectedCourse ? (
        <>
          <Text style={styles.sectionTitle}>
            2. Manage Students for {selectedCourse.course_code} ({selectedCourse.students.length} enrolled)
          </Text>
          <AppInput
            value={search}
            onChangeText={setSearch}
            placeholder="Filter students by name or registration number..."
          />

          {students.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.muted}>No students available.</Text>
            </View>
          ) : (
            students.map((student) => {
              const enrolled = enrolledIds.has(student.id);
              const busy = busyStudentId === student.id;
              return (
                <View key={student.id} style={styles.studentCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.studentName}>
                      {student.first_name} {student.last_name}
                    </Text>
                    <Text style={styles.muted}>
                      {student.registration_number} · {student.department}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.actionPill,
                      enrolled ? styles.removePill : styles.enrollPill,
                    ]}
                    disabled={busy}
                    onPress={() => void toggleEnrollment(student)}>
                    <Text style={enrolled ? styles.removeText : styles.enrollText}>
                      {busy ? 'Saving...' : enrolled ? 'Remove' : '+ Enroll'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </>
      ) : null}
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: Colors.background,
  },
  okBanner: {
    backgroundColor: Colors.successLight,
    color: Colors.success,
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
    fontSize: 13,
    fontWeight: '600',
  },
  errBanner: {
    backgroundColor: Colors.dangerLight,
    color: Colors.danger,
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  muted: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  courseChip: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 12,
    marginRight: 10,
    width: 170,
  },
  courseChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  courseChipCode: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  courseChipTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 2,
  },
  courseChipTextActive: {
    color: Colors.primaryDark,
  },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  studentName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  actionPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  enrollPill: {
    backgroundColor: Colors.primaryLight,
  },
  removePill: {
    backgroundColor: Colors.dangerLight,
  },
  enrollText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  removeText: {
    color: Colors.danger,
    fontSize: 12,
    fontWeight: '700',
  },
});
