import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { Colors } from '@/constants/Colors';
import { getApiErrorMessage } from '@/services/api';
import type { User, UserCreatePayload, UserRole, UserUpdatePayload } from '@/types';

interface UserFormModalProps {
  visible: boolean;
  initialUser?: User | null;
  onClose: () => void;
  onCreate: (payload: UserCreatePayload) => Promise<void>;
  onUpdate: (userId: number, payload: UserUpdatePayload) => Promise<void>;
}

export function UserFormModal({
  visible,
  initialUser,
  onClose,
  onCreate,
  onUpdate,
}: UserFormModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setError(null);
    if (initialUser) {
      setFullName(initialUser.full_name);
      setEmail(initialUser.email);
      setPassword('');
      setRole(initialUser.role);
      setIsActive(initialUser.is_active);
    } else {
      setFullName('');
      setEmail('');
      setPassword('');
      setRole('student');
      setIsActive(true);
    }
  }, [initialUser, visible]);

  const handleSave = async () => {
    setError(null);
    if (!fullName.trim() || !email.trim()) {
      setError('Full name and email are required.');
      return;
    }
    if (!initialUser && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (initialUser && password.length > 0 && password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (initialUser) {
        const payload: UserUpdatePayload = {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          role,
          is_active: isActive,
        };
        if (password.trim()) {
          payload.password = password;
        }
        await onUpdate(initialUser.id, payload);
      } else {
        await onCreate({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
        });
      }
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save user account.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{initialUser ? 'Edit User' : 'Create New User'}</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {error ? <Text style={styles.errorBox}>{error}</Text> : null}

            <AppInput
              label="Full Name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Alice Johnson"
            />
            <AppInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="user@school.edu"
            />
            <AppInput
              label={initialUser ? 'New Password (Optional)' : 'Password'}
              value={password}
              onChangeText={setPassword}
              isPassword
              placeholder={initialUser ? 'Leave blank to keep current password' : 'Minimum 6 characters'}
            />

            <Text style={styles.fieldLabel}>Role</Text>
            <View style={styles.chipRow}>
              {(['student', 'admin'] as const).map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.chip, role === r && styles.chipSelected]}
                  onPress={() => setRole(r)}>
                  <Text style={[styles.chipText, role === r && styles.chipTextSelected]}>
                    {r === 'admin' ? 'Administrator' : 'Student'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {initialUser ? (
              <View style={styles.switchRow}>
                <View>
                  <Text style={styles.switchLabel}>Account Active</Text>
                  <Text style={styles.switchSub}>Inactive users cannot log in</Text>
                </View>
                <Switch
                  value={isActive}
                  onValueChange={setIsActive}
                  trackColor={{ true: Colors.primary, false: Colors.border }}
                />
              </View>
            ) : null}

            <AppButton
              title={initialUser ? 'Save User Changes' : 'Create User'}
              onPress={handleSave}
              loading={loading}
              style={{ marginTop: 10, marginBottom: 20 }}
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
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    alignItems: 'center',
  },
  chipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  switchSub: {
    fontSize: 12,
    color: Colors.textMuted,
  },
});
