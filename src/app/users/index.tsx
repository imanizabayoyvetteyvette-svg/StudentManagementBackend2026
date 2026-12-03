import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { RoleBadge } from '@/components/RoleBadge';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage, usersApi } from '@/services/api';
import type { User, UserRole } from '@/types';

const ROLES: UserRole[] = ['admin', 'teacher', 'student'];

export default function UserManagementScreen() {
  const { user: currentUser, isAdmin } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('teacher');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await usersApi.list({
        role: roleFilter === 'all' ? undefined : roleFilter,
        search: search.trim() || undefined,
      });
      setUsers(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, roleFilter, search]);

  useFocusEffect(
    useCallback(() => {
      void loadUsers();
    }, [loadUsers])
  );

  if (!isAdmin) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorBox}>Administrator access is required to manage users.</Text>
        <AppButton title="Go Back" onPress={() => router.back()} style={{ marginTop: 12 }} />
      </View>
    );
  }

  const handleCreateUser = async () => {
    setFormError(null);
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setFormError('Enter full name, valid email, and password (min 6 characters).');
      return;
    }
    setSaving(true);
    try {
      await usersApi.create({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
      });
      setModalOpen(false);
      setFullName('');
      setEmail('');
      setPassword('');
      await loadUsers();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Failed to create user.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (target: User) => {
    try {
      const updated = await usersApi.update(target.id, { is_active: !target.is_active });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update user status.'));
    }
  };

  const deleteUser = async (target: User) => {
    const runDelete = async () => {
      try {
        await usersApi.remove(target.id);
        setUsers((prev) => prev.filter((u) => u.id !== target.id));
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to delete user.'));
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Delete user ${target.email}?`)) {
        await runDelete();
      }
      return;
    }
    Alert.alert('Delete User', `Delete ${target.email}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void runDelete() },
    ]);
  };

  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <View style={styles.searchRow}>
          <AppInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search name or email..."
            containerStyle={{ flex: 1, marginBottom: 0 }}
          />
          <AppButton
            title="+ User"
            onPress={() => {
              setFormError(null);
              setModalOpen(true);
            }}
            style={{ marginLeft: 8, paddingHorizontal: 14 }}
          />
        </View>
        <View style={styles.filterRow}>
          {(['all', ...ROLES] as const).map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.chip, roleFilter === r && styles.chipActive]}
              onPress={() => setRoleFilter(r)}>
              <Text style={[styles.chipText, roleFilter === r && styles.chipTextActive]}>
                {r === 'all' ? 'All' : r.charAt(0).toUpperCase() + r.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {error ? <Text style={[styles.errorBox, { margin: 16 }]}>{error}</Text> : null}

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 32 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          {users.length === 0 ? (
            <Text style={styles.emptyText}>No matching users found.</Text>
          ) : (
            users.map((u) => {
              const isSelf = u.id === currentUser?.id;
              return (
                <View key={u.id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.userName}>
                        {u.full_name} {isSelf ? '(You)' : ''}
                      </Text>
                      <Text style={styles.userEmail}>{u.email}</Text>
                    </View>
                    <RoleBadge role={u.role} />
                  </View>

                  <View style={styles.cardActions}>
                    <Text style={[styles.statusText, !u.is_active && styles.inactiveText]}>
                      {u.is_active ? 'Active' : 'Disabled'}
                    </Text>
                    {!isSelf ? (
                      <View style={{ flexDirection: 'row', gap: 14 }}>
                        <TouchableOpacity onPress={() => void toggleActive(u)}>
                          <Text style={styles.actionLink}>
                            {u.is_active ? 'Disable' : 'Enable'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => void deleteUser(u)}>
                          <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create User / Teacher</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Text style={styles.closeText}>Cancel</Text>
              </TouchableOpacity>
            </View>
            {formError ? <Text style={styles.errorBox}>{formError}</Text> : null}
            <AppInput label="Full Name" value={fullName} onChangeText={setFullName} placeholder="Dr. Samuel N." />
            <AppInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="teacher@school.edu"
            />
            <AppInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              isPassword
              placeholder="Min 6 characters"
            />
            <Text style={styles.fieldLabel}>Role</Text>
            <View style={styles.roleRow}>
              {ROLES.map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.roleOption, role === r && styles.roleOptionActive]}
                  onPress={() => setRole(r)}>
                  <Text style={[styles.chipText, role === r && styles.chipTextActive]}>
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <AppButton title="Create Account" onPress={handleCreateUser} loading={saving} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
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
  filterRow: {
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
  listContent: {
    padding: 16,
    paddingBottom: 32,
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
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  userEmail: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.success,
  },
  inactiveText: {
    color: Colors.danger,
  },
  actionLink: {
    fontSize: 13,
    fontWeight: '700',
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
  emptyText: {
    textAlign: 'center',
    color: Colors.textMuted,
    marginTop: 32,
  },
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
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  closeText: {
    color: Colors.primary,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  roleOption: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    alignItems: 'center',
  },
  roleOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
});
