import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/Colors';
import type { UserRole } from '@/types';

export function RoleBadge({ role }: { role: UserRole }) {
  const isAdmin = role === 'admin';
  return (
    <View style={[styles.badge, isAdmin ? styles.adminBg : styles.studentBg]}>
      <Text style={[styles.text, isAdmin ? styles.adminText : styles.studentText]}>
        {isAdmin ? 'Administrator' : 'Student'}
      </Text>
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
  studentText: {
    color: Colors.secondary,
  },
});
