import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { Colors } from '@/constants/Colors';
import { getApiErrorMessage } from '@/services/api';
import type { Course, CoursePayload } from '@/types';

interface CourseFormModalProps {
  visible: boolean;
  initialCourse?: Course | null;
  onClose: () => void;
  onSubmit: (payload: CoursePayload) => Promise<void>;
}

export function CourseFormModal({
  visible,
  initialCourse,
  onClose,
  onSubmit,
}: CourseFormModalProps) {
  const [courseCode, setCourseCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [credits, setCredits] = useState('3');
  const [department, setDepartment] = useState('');
  const [instructor, setInstructor] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setError(null);
      if (initialCourse) {
        setCourseCode(initialCourse.course_code);
        setTitle(initialCourse.title);
        setDescription(initialCourse.description || '');
        setCredits(String(initialCourse.credits));
        setDepartment(initialCourse.department);
        setInstructor(initialCourse.instructor || '');
      } else {
        setCourseCode('');
        setTitle('');
        setDescription('');
        setCredits('3');
        setDepartment('');
        setInstructor('');
      }
    }
  }, [initialCourse, visible]);

  const handleSave = async () => {
    setError(null);
    const parsedCredits = Number.parseInt(credits, 10);
    if (!courseCode.trim() || !title.trim() || !department.trim()) {
      setError('Course code, title, and department are required.');
      return;
    }
    if (Number.isNaN(parsedCredits) || parsedCredits < 1 || parsedCredits > 30) {
      setError('Credits must be a number between 1 and 30.');
      return;
    }

    setLoading(true);
    try {
      await onSubmit({
        course_code: courseCode.trim().toUpperCase(),
        title: title.trim(),
        description: description.trim() || undefined,
        credits: parsedCredits,
        department: department.trim(),
        instructor: instructor.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save course.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {initialCourse ? 'Edit Course' : 'Create New Course'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {error ? <Text style={styles.errorBox}>{error}</Text> : null}

            <AppInput
              label="Course Code"
              value={courseCode}
              onChangeText={setCourseCode}
              autoCapitalize="characters"
              placeholder="CSC301"
            />
            <AppInput
              label="Course Title"
              value={title}
              onChangeText={setTitle}
              placeholder="Database Management Systems"
            />
            <AppInput
              label="Department"
              value={department}
              onChangeText={setDepartment}
              placeholder="Computer Science"
            />
            <AppInput
              label="Credits"
              value={credits}
              onChangeText={setCredits}
              keyboardType="number-pad"
              placeholder="3"
            />
            <AppInput
              label="Instructor (Optional)"
              value={instructor}
              onChangeText={setInstructor}
              placeholder="Dr. Samuel N."
            />
            <AppInput
              label="Description (Optional)"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              placeholder="Course overview and syllabus summary..."
              style={{ minHeight: 80, textAlignVertical: 'top' }}
            />

            <AppButton
              title={initialCourse ? 'Save Course' : 'Create Course'}
              onPress={handleSave}
              loading={loading}
              style={{ marginTop: 8, marginBottom: 20 }}
            />
          </ScrollView>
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
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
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
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 13,
    fontWeight: '600',
  },
});
