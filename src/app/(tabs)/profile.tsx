import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { RoleBadge } from '@/components/RoleBadge';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { API_BASE_URL } from '@/services/api';

export default function ProfileScreen() {
  const { user, logout } = useAuth();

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

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Backend Connection</Text>
        <Text style={styles.label}>Project Name</Text>
        <Text style={styles.value}>studentmanagementbackend</Text>
        <Text style={styles.label}>API Base URL</Text>
        <Text style={styles.value}>{API_BASE_URL}</Text>
        <Text style={styles.label}>Swagger Docs</Text>
        <Text style={styles.value}>http://127.0.0.1:8000/api/docs</Text>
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
});
