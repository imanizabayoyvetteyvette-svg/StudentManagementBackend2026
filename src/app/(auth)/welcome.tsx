import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Colors } from '@/constants/Colors';
import { API_BASE_URL } from '@/services/api';

const FEATURES = [
  {
    icon: 'people-outline' as const,
    title: 'Student Directory & Profiles',
    desc: 'Register, search, filter, and manage full academic student records.',
  },
  {
    icon: 'book-outline' as const,
    title: 'Course Catalog & Enrollments',
    desc: 'Create academic courses and enroll or remove students in seconds.',
  },
  {
    icon: 'shield-checkmark-outline' as const,
    title: 'Role-Based Access Control',
    desc: 'Dedicated Administrator and Student portals secured by JWT.',
  },
];

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={styles.hero}>
        <View style={styles.logoBadge}>
          <Ionicons name="school" size={40} color="#FFFFFF" />
        </View>
        <Text style={styles.title}>Student Management System</Text>
        <Text style={styles.subtitle}>
          Manage students, courses, enrollments, and academic accounts from anywhere.
        </Text>
      </View>

      <View style={styles.featureList}>
        {FEATURES.map((item) => (
          <View key={item.title} style={styles.featureCard}>
            <View style={styles.featureIcon}>
              <Ionicons name={item.icon} size={22} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.featureTitle}>{item.title}</Text>
              <Text style={styles.featureDesc}>{item.desc}</Text>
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
          style={{ marginTop: 10 }}
        />
      </View>

      <Text style={styles.serverInfo}>Backend API: {API_BASE_URL}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  hero: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoBadge: {
    width: 78,
    height: 78,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 27,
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
  featureList: {
    gap: 12,
    marginBottom: 28,
  },
  featureCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  featureIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  featureDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  actions: {
    marginBottom: 18,
  },
  serverInfo: {
    textAlign: 'center',
    fontSize: 11,
    color: Colors.textMuted,
  },
});
