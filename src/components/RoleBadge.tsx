import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/Colors';
import type { UserRole } from '@/types';

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  teacher: 'Teacher',
  student: 'Student',
};

export function RoleBadge({ role }: { role: UserRole }) {
  const bgStyle =
    role === 'admin'
      ? styles.adminBg
      : role === 'teacher'
        ? styles.teacherBg
        : styles.studentBg;
  const textStyle =
    role === 'admin'
      ? styles.adminText
      : role === 'teacher'
        ? styles.teacherText
        : styles.studentText;

  return (
    <View style={[styles.badge, bgStyle]}>
      <Text style={[styles.text, textStyle]}>{ROLE_LABELS[role] || role}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  adminBg: {
    backgroundColor: Colors.primaryLight,
  },
  teacherBg: {
    backgroundColor: Colors.warningLight,
  },
  studentBg: {
    backgroundColor: Colors.secondaryLight,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
  adminText: {
    color: Colors.primaryDark,
  },
  teacherText: {
    color: Colors.warning,
  },
  studentText: {
    color: Colors.secondary,
  },
});
