import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { StudentForm } from '@/components/StudentForm';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { studentsApi } from '@/services/api';
import type { StudentPayload } from '@/types';

export default function AddStudentScreen() {
  const { isAdmin } = useAuth();
  const router = useRouter();

  if (!isAdmin) {
    return (
      <View style={styles.center}>
        <Text style={styles.deniedText}>Only administrators can register new students.</Text>
        <AppButton title="Go Back" onPress={() => router.back()} style={{ marginTop: 14 }} />
      </View>
    );
  }

  const handleCreate = async (payload: StudentPayload) => {
    const created = await studentsApi.create(payload);
    router.replace({ pathname: '/student/[id]', params: { id: String(created.id) } });
  };

  return (
    <View style={styles.root}>
      <StudentForm submitLabel="Register Student" onSubmit={handleCreate} />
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
  deniedText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.danger,
    textAlign: 'center',
  },
});
