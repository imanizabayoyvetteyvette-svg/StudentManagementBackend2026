import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppInput } from '@/components/AppInput';
import { Colors } from '@/constants/Colors';
import { getApiErrorMessage, studentsApi } from '@/services/api';
import type { Student } from '@/types';

interface EnrollStudentModalProps {
  visible: boolean;
  enrolledStudentIds: number[];
  onClose: () => void;
  onSelectStudent: (studentId: number) => Promise<void>;
}

export function EnrollStudentModal({
  visible,
  enrolledStudentIds,
  onClose,
  onSelectStudent,
}: EnrollStudentModalProps) {
  const [search, setSearch] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await studentsApi.list({ search: search.trim() || undefined, limit: 50 });
        if (active) {
          setStudents(res.items.filter((s) => !enrolledStudentIds.includes(s.id)));
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load students.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [enrolledStudentIds, search, visible]);

  const handleEnroll = async (studentId: number) => {
    setError(null);
    setSubmittingId(studentId);
    try {
      await onSelectStudent(studentId);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to enroll student.'));
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Assign Student to Course</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>

          <AppInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search student by name or reg number..."
          />

          {error ? <Text style={styles.errorBox}>{error}</Text> : null}

          {loading ? (
            <ActivityIndicator color={Colors.primary} style={{ marginVertical: 24 }} />
          ) : (
            <FlatList
              data={students}
              keyExtractor={(item) => String(item.id)}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No available students found to enroll.</Text>
              }
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.studentRow}
                  onPress={() => handleEnroll(item.id)}
                  disabled={submittingId !== null}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.studentName}>
                      {item.first_name} {item.last_name}
                    </Text>
                    <Text style={styles.studentMeta}>
                      {item.registration_number} · {item.department}
                    </Text>
                  </View>
                  <Text style={styles.enrollAction}>
                    {submittingId === item.id ? 'Adding...' : '+ Enroll'}
                  </Text>
                </TouchableOpacity>
              )}
            />
          )}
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
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  closeText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
  errorBox: {
    backgroundColor: Colors.dangerLight,
    color: Colors.danger,
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    fontSize: 13,
  },
  emptyText: {
    textAlign: 'center',
    color: Colors.textMuted,
    paddingVertical: 24,
  },
  studentRow: {
    backgroundColor: Colors.card,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  studentName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  studentMeta: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  enrollAction: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 14,
  },
});
