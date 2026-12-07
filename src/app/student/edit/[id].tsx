import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { StudentForm } from '@/components/StudentForm';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage, studentsApi } from '@/services/api';
import type { Student, StudentPayload } from '@/types';

export default function EditStudentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isStaff } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const studentId = Number(id);

  useEffect(() => {
    if (Number.isNaN(studentId)) {
      setError('Invalid student ID.');
      setLoading(false);
      return;
    }
    const load = async () => {
      try {
        const data = await studentsApi.getById(studentId);
        setStudent(data);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load student record.'));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [studentId]);

  if (!isStaff) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Only administrators and assigned teachers can edit students.</Text>
        <AppButton title="Go Back" onPress={() => router.back()} style={{ marginTop: 14 }} />
      </View>
    );
  }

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

  const handleUpdate = async (payload: StudentPayload) => {
    await studentsApi.update(studentId, payload);
    router.back();
  };

  return (
    <View style={styles.root}>
      <StudentForm initialStudent={student} submitLabel="Save Changes" onSubmit={handleUpdate} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 16,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: Colors.background,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
});
