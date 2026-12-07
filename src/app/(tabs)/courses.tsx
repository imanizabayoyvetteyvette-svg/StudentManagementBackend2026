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
import { CourseFormModal } from '@/components/CourseFormModal';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { coursesApi, getApiErrorMessage } from '@/services/api';
import type { Course, CoursePayload } from '@/types';

export default function CoursesScreen() {
  const { token, isAdmin, isTeacher } = useAuth();
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState('');
  const [onlyAssigned, setOnlyAssigned] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCourses = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await coursesApi.list({
        search: search.trim() || undefined,
        assigned_to_me: isTeacher && onlyAssigned ? true : undefined,
        limit: 100,
      });
      setCourses(res.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch courses.'));
    } finally {
      setLoading(false);
    }
  }, [isTeacher, onlyAssigned, search, token]);

  useFocusEffect(
    useCallback(() => {
      void loadCourses();
    }, [loadCourses])
  );

  const handleCreateCourse = async (payload: CoursePayload) => {
    await coursesApi.create(payload);
    await loadCourses();
  };

  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <View style={styles.searchRow}>
          <AppInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search course code, title, instructor..."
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
        {isTeacher ? (
          <View style={styles.filterChips}>
            <TouchableOpacity
              style={[styles.chip, !onlyAssigned && styles.chipActive]}
              onPress={() => setOnlyAssigned(false)}>
              <Text style={[styles.chipText, !onlyAssigned && styles.chipTextActive]}>
                All Courses
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chip, onlyAssigned && styles.chipActive]}
              onPress={() => setOnlyAssigned(true)}>
              <Text style={[styles.chipText, onlyAssigned && styles.chipTextActive]}>
                Assigned to Me
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {error ? <Text style={styles.errorBox}>{error}</Text> : null}

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={courses}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          onRefresh={loadCourses}
          refreshing={loading}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="book-outline" size={38} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>No courses found</Text>
              <Text style={styles.emptySub}>
                {isAdmin
                  ? 'Tap "+ Add" to create a course.'
                  : 'No matching courses in catalog.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() =>
                router.push({ pathname: '/course/[id]', params: { id: String(item.id) } })
              }>
              <View style={styles.cardTop}>
                <View style={styles.codeBadge}>
                  <Text style={styles.codeText}>{item.course_code}</Text>
                </View>
                <Text style={styles.credits}>{item.credits} Credits</Text>
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.meta}>
                {item.department}
                {item.teacher?.full_name
                  ? ` · ${item.teacher.full_name}`
                  : item.instructor
                    ? ` · ${item.instructor}`
                    : ''}
              </Text>
              <Text style={styles.meta}>Enrolled students: {item.students.length}</Text>
            </TouchableOpacity>
          )}
        />
      )}

      <CourseFormModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSubmit={handleCreateCourse}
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
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterChips: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  chipTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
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
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  codeBadge: {
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  codeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.secondary,
  },
  credits: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  meta: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 3,
  },
});
