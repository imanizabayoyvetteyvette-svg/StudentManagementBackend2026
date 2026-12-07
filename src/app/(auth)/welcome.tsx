import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Colors } from '@/constants/Colors';
import { getCurrentApiBaseUrl } from '@/services/api';

const HIGHLIGHTS = [
  {
    icon: 'shield-checkmark-outline' as const,
    title: 'Role-Based Access Control',
    desc: 'Dedicated Administrator, Teacher, and Student portals secured by JWT.',
  },
  {
    icon: 'people-outline' as const,
    title: 'Student Directory & Profiles',
    desc: 'Register, search, filter, and manage full academic student records.',
  },
  {
    icon: 'book-outline' as const,
    title: 'Course Catalog & Enrollments',
    desc: 'Live MySQL database sync via FastAPI REST backend.',
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const [serverUrl, setServerUrl] = useState(getCurrentApiBaseUrl());

  useFocusEffect(
    useCallback(() => {
      setServerUrl(getCurrentApiBaseUrl());
    }, [])
  );

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.heroBox}>
        <View style={styles.logoCircle}>
          <Ionicons name="school" size={44} color="#FFFFFF" />
        </View>
        <Text style={styles.badge}>UNIVERSITY PORTAL 2026</Text>
        <Text style={styles.title}>Student Management System</Text>
        <Text style={styles.subtitle}>
          Manage students, courses, enrollments, and academic records seamlessly from your phone or desktop.
        </Text>
      </View>

      <View style={styles.card}>
        {HIGHLIGHTS.map((item) => (
          <View key={item.title} style={styles.highlightRow}>
            <View style={styles.highlightIcon}>
              <Ionicons name={item.icon} size={20} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.highlightTitle}>{item.title}</Text>
              <Text style={styles.highlightDesc}>{item.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <AppButton title="Sign In" onPress={() => router.push('/(auth)/login')} />
        <AppButton
          title="Create Account"
          variant="outline"
          onPress={() => router.push('/(auth)/register')}
        />
      </View>

      <TouchableOpacity style={styles.settingsLink} onPress={() => router.push('/settings')}>
        <Ionicons name="settings-outline" size={16} color={Colors.textMuted} />
        <Text style={styles.settingsText}>Server: {serverUrl}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  heroBox: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoCircle: {
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  badge: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    color: Colors.primary,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 22,
    gap: 14,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  highlightIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  highlightDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
    lineHeight: 17,
  },
  actions: {
    gap: 10,
  },
  settingsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 20,
  },
  settingsText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
});
