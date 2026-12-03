import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { RoleBadge } from '@/components/RoleBadge';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import {
  getApiErrorMessage,
  getCurrentApiBaseUrl,
  getSwaggerDocsUrl,
  studentsApi,
  usersApi,
} from '@/services/api';
import type { Student } from '@/types';

export default function ProfileScreen() {
  const { user, isAdmin, isStudent, logout, refreshUser } = useAuth();
  const router = useRouter();
  const [studentProfile, setStudentProfile] = useState<Student | null>(null);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      setFullName(user?.full_name || '');
      if (isStudent) {
        studentsApi
          .getMe()
          .then(setStudentProfile)
          .catch(() => setStudentProfile(null));
      } else {
        setStudentProfile(null);
      }
    }, [isStudent, user?.full_name])
  );

  const handleSaveProfile = async () => {
    setStatusMsg(null);
    if (!fullName.trim() || fullName.trim().length < 2) {
      setStatusMsg({ type: 'err', text: 'Full name must be at least 2 characters.' });
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setStatusMsg({ type: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    setSaving(true);
    try {
      await usersApi.updateMe({
        full_name: fullName.trim(),
        current_password: newPassword ? currentPassword : undefined,
        new_password: newPassword || undefined,
      });
      await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      setStatusMsg({ type: 'ok', text: 'Profile updated successfully.' });
    } catch (err) {
      setStatusMsg({ type: 'err', text: getApiErrorMessage(err, 'Failed to update profile.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.full_name || 'Account'}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        {user ? (
          <View style={{ marginTop: 10 }}>
            <RoleBadge role={user.role} />
          </View>
        ) : null}
      </View>

      {isStudent && studentProfile ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Academic Information</Text>
          <Text style={styles.label}>Registration Number</Text>
          <Text style={styles.value}>{studentProfile.registration_number}</Text>
          <Text style={styles.label}>Department & Year</Text>
          <Text style={styles.value}>
            {studentProfile.department} · {studentProfile.academic_year}
          </Text>
          <Text style={styles.label}>Enrolled Courses</Text>
          <Text style={styles.value}>{studentProfile.courses.length} course(s)</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Update Account</Text>
        {statusMsg ? (
          <Text style={statusMsg.type === 'ok' ? styles.okBox : styles.errBox}>
            {statusMsg.text}
          </Text>
        ) : null}
        <AppInput label="Full Name" value={fullName} onChangeText={setFullName} />
        <AppInput
          label="Current Password (only if changing password)"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          isPassword
          placeholder="Optional"
        />
        <AppInput
          label="New Password (Optional)"
          value={newPassword}
          onChangeText={setNewPassword}
          isPassword
          placeholder="Min 6 characters"
        />
        <AppButton title="Save Profile" onPress={handleSaveProfile} loading={saving} />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Backend Connection</Text>
        <Text style={styles.label}>API Base URL</Text>
        <Text style={styles.value}>{getCurrentApiBaseUrl()}</Text>
        <Text style={styles.label}>Swagger Docs</Text>
        <Text style={styles.value}>{getSwaggerDocsUrl()}</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <AppButton
            title="Settings"
            variant="outline"
            onPress={() => router.push('/settings')}
            style={{ flex: 1 }}
          />
          {isAdmin ? (
            <AppButton
              title="Users"
              variant="secondary"
              onPress={() => router.push('/users')}
              style={{ flex: 1 }}
            />
          ) : null}
        </View>
      </View>

      <AppButton title="Sign Out" variant="danger" onPress={logout} />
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
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  email: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 8,
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 2,
  },
  okBox: {
    backgroundColor: Colors.successLight,
    color: Colors.success,
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  errBox: {
    backgroundColor: Colors.dangerLight,
    color: Colors.danger,
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    fontSize: 13,
    fontWeight: '600',
  },
});
