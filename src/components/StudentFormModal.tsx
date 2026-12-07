import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { StudentForm } from '@/components/StudentForm';
import { Colors } from '@/constants/Colors';
import type { Student, StudentPayload } from '@/types';

interface StudentFormModalProps {
  visible: boolean;
  initialStudent?: Student | null;
  onClose: () => void;
  onSubmit: (payload: StudentPayload) => Promise<void>;
}

export function StudentFormModal({
  visible,
  initialStudent,
  onClose,
  onSubmit,
}: StudentFormModalProps) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {initialStudent ? 'Edit Student' : 'Register New Student'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeText}>Cancel</Text>
            </TouchableOpacity>
          </View>
          <StudentForm
            initialStudent={initialStudent}
            submitLabel={initialStudent ? 'Save Changes' : 'Register Student'}
            onSubmit={onSubmit}
            onSuccess={onClose}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '92%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  closeText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 15,
  },
});
