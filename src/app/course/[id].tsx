import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { CourseFormModal } from '@/components/CourseFormModal';
import { EnrollStudentModal } from '@/components/EnrollStudentModal';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { coursesApi, getApiErrorMessage } from '@/services/api';
import type { Course, CoursePayload } from '@/types';

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, isAdmin, isTeacher } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [editVisible, setEditVisible] = useState(false);
  const [enrollVisible, setEnrollVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const courseId = Number(id);

  const loadCourse = useCallback(async () => {
    if (Number.isNaN(courseId)) return;
    setLoading(true);
    setError(null);
    try {
      const data = await coursesApi.getById(courseId);
      setCourse(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load course details.'));
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    void loadCourse();
  }, [loadCourse]);

  const canManageEnrollments =
    isAdmin || (isTeacher && Boolean(course?.teacher_id && course.teacher_id === user?.id));

  const handleUpdate = async (payload: CoursePayload) => {
    const updated = await coursesApi.update(courseId, payload);
    setCourse(updated);
  };

  const handleEnroll = async (studentId: number) => {
    const updated = await coursesApi.enrollStudent(courseId, studentId);
    setCourse(updated);
  };

  const handleUnenroll = async (studentId: number) => {
    try {
      const updated = await coursesApi.removeStudent(courseId, studentId);
      setCourse(updated);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to remove student from course.'));
    }
  };

  const executeDelete = async () => {
    try {
      await coursesApi.remove(courseId);
      router.back();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete course.'));
    }
  };

  const handleDelete = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Delete this course permanently?')) {
        void executeDelete();
      }
      return;
    }
    Alert.alert('Delete Course', 'Are you sure you want to delete this course?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void executeDelete() },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (error || !course) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Course not found.'}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.codeBadge}>
          <Text style={styles.codeText}>{course.course_code}</Text>
        </View>
        <Text style={styles.title}>{course.title}</Text>
        <Text style={styles.meta}>
          {course.department} · {course.credits} Credits
        </Text>
        {course.teacher?.full_name || course.instructor ? (
          <Text style={styles.meta}>
            Instructor: {course.teacher?.full_name || course.instructor}
          </Text>
        ) : null}
        {course.description ? <Text style={styles.description}>{course.description}</Text> : null}
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Enrolled Students ({course.students.length})</Text>
          {canManageEnrollments ? (
            <TouchableOpacity onPress={() => setEnrollVisible(true)}>
              <Text style={styles.addLink}>+ Assign Student</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {course.students.length === 0 ? (
          <Text style={styles.emptyText}>No students assigned to this course yet.</Text>
        ) : (
          course.students.map((student) => (
            <View key={student.id} style={styles.studentRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.studentName}>
                  {student.first_name} {student.last_name}
                </Text>
                <Text style={styles.studentMeta}>
                  {student.registration_number} · {student.department}
                </Text>
              </View>
              {canManageEnrollments ? (
                <TouchableOpacity onPress={() => void handleUnenroll(student.id)}>
                  <Text style={styles.removeLink}>Remove</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ))
        )}
      </View>

      {isAdmin ? (
        <View style={styles.actions}>
          <AppButton
            title="Edit Course"
            onPress={() => setEditVisible(true)}
            style={{ flex: 1 }}
          />
          <AppButton
            title="Delete"
            variant="danger"
            onPress={handleDelete}
            style={{ flex: 1 }}
          />
        </View>
      ) : null}

      <CourseFormModal
        visible={editVisible}
        initialCourse={course}
        onClose={() => setEditVisible(false)}
        onSubmit={handleUpdate}
      />

      <EnrollStudentModal
        visible={enrollVisible}
        enrolledStudentIds={course.students.map((s) => s.id)}
        onClose={() => setEnrollVisible(false)}
        onSelectStudent={handleEnroll}
      />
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: Colors.background,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 15,
    fontWeight: '600',
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  codeBadge: {
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  codeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.secondary,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.text,
  },
  meta: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 4,
  },
  description: {
    fontSize: 14,
    color: Colors.text,
    marginTop: 12,
    lineHeight: 20,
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
  addLink: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 13,
  },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  studentName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  studentMeta: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  removeLink: {
    color: Colors.danger,
    fontSize: 13,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
});
