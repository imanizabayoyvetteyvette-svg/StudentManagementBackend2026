import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { StudentFormModal } from '@/components/StudentFormModal';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage, studentsApi } from '@/services/api';
import type { Student, StudentPayload } from '@/types';

export default function StudentsScreen() {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStudents = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await studentsApi.list({
        search: search.trim() || undefined,
        department: departmentFilter.trim() || undefined,
        limit: 100,
      });
      setStudents(res.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch students.'));
    } finally {
      setLoading(false);
    }
  }, [departmentFilter, search]);

  useFocusEffect(
    useCallback(() => {
      void loadStudents();
    }, [loadStudents])
  );

  const handleCreateStudent = async (payload: StudentPayload) => {
    await studentsApi.create(payload);
    await loadStudents();
  };

  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <AppInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search name, email, or reg number..."
          containerStyle={{ marginBottom: 8 }}
        />
        <View style={styles.filterRow}>
          <AppInput
            value={departmentFilter}
            onChangeText={setDepartmentFilter}
            placeholder="Filter by department..."
            containerStyle={{ flex: 1, marginBottom: 0 }}
          />
          {isAdmin ? (
            <AppButton
              title="+ Add"
              onPress={() => setModalVisible(true)}
              style={{ marginLeft: 8, paddingHorizontal: 16 }}
            />
          ) : null}
        </View>
      </View>

      {error ? <Text style={styles.errorBox}>{error}</Text> : null}

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={students}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          onRefresh={loadStudents}
          refreshing={loading}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="people-outline" size={38} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>No students found</Text>
              <Text style={styles.emptySub}>
                {isAdmin
                  ? 'Tap "+ Add" to register the first student.'
                  : 'Try adjusting your search or filter.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() =>
                router.push({ pathname: '/student/[id]', params: { id: String(item.id) } })
              }>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {item.first_name} {item.last_name}
                  </Text>
                  <Text style={styles.regNumber}>{item.registration_number}</Text>
                </View>
                <View style={styles.yearBadge}>
                  <Text style={styles.yearText}>{item.academic_year}</Text>
                </View>
              </View>
              <Text style={styles.meta}>
                {item.department} · {item.email}
              </Text>
              <Text style={styles.meta}>
                Courses enrolled: {item.courses.length}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}

      <StudentFormModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSubmit={handleCreateStudent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  toolbar: {
    padding: 16,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorBox: {
    backgroundColor: Colors.dangerLight,
    color: Colors.danger,
    margin: 16,
    padding: 12,
    borderRadius: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 10,
  },
  emptySub: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  regNumber: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
    marginTop: 2,
  },
  yearBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  yearText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  meta: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
