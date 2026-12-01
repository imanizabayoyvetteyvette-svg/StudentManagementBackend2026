import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { StudentFormModal } from '@/components/StudentFormModal';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage, studentsApi } from '@/services/api';
import type { Student, StudentPayload } from '@/types';

export default function StudentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isAdmin } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [editVisible, setEditVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const studentId = Number(id);

  const loadStudent = useCallback(async () => {
    if (Number.isNaN(studentId)) return;
    setLoading(true);
    setError(null);
    try {
      const data = await studentsApi.getById(studentId);
      setStudent(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load student details.'));
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    void loadStudent();
  }, [loadStudent]);

  const handleUpdate = async (payload: StudentPayload) => {
    const updated = await studentsApi.update(studentId, payload);
    setStudent(updated);
  };

  const executeDelete = async () => {
    try {
      await studentsApi.remove(studentId);
      router.back();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete student.'));
    }
  };

  const handleDelete = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Delete this student record permanently?')) {
        void executeDelete();
      }
      return;
    }
    Alert.alert('Delete Student', 'Are you sure you want to delete this student?', [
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

  if (error || !student) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Student not found.'}</Text>
      </View>
    );
  }

  const infoRows: Array<[string, string]> = [
    ['Registration Number', student.registration_number],
    ['Email', student.email],
    ['Gender', student.gender],
    ['Date of Birth', student.date_of_birth],
    ['Phone Number', student.phone_number],
    ['Address', student.address],
    ['Department', student.department],
    ['Academic Year', student.academic_year],
  ];

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.name}>
          {student.first_name} {student.last_name}
        </Text>
        <Text style={styles.reg}>{student.registration_number}</Text>

        <View style={styles.divider} />

        {infoRows.map(([label, value]) => (
          <View key={label} style={styles.row}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Enrolled Courses ({student.courses.length})</Text>
        {student.courses.length === 0 ? (
          <Text style={styles.emptyText}>Not enrolled in any courses yet.</Text>
        ) : (
          student.courses.map((course) => (
            <View key={course.id} style={styles.courseItem}>
              <Text style={styles.courseTitle}>
                {course.course_code} · {course.title}
              </Text>
              <Text style={styles.courseMeta}>
                {course.department} · {course.credits} Credits
              </Text>
            </View>
          ))
        )}
      </View>

      {isAdmin ? (
        <View style={styles.actions}>
          <AppButton
            title="Edit Student"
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

      <StudentFormModal
        visible={editVisible}
        initialStudent={student}
        onClose={() => setEditVisible(false)}
        onSubmit={handleUpdate}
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
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  reg: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 14,
  },
  row: {
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 13,
  },
  courseItem: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  courseTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  courseMeta: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
});
