
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/Colors';
import { AuthProvider, useAuth } from '@/context/AuthContext';

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { token, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      void SplashScreen.hideAsync();
    }
  }, [isLoading]);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const onSettingsScreen = segments[0] === 'settings';

    if (!token && !inAuthGroup && !onSettingsScreen) {
      router.replace('/(auth)/welcome');
    } else if (token && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isLoading, router, segments, token]);

  if (isLoading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>
          Connecting to Student Management Portal...
        </Text>
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="student/create"
        options={{ headerShown: true, title: 'Add Student', headerTintColor: Colors.primary }}
      />
      <Stack.Screen
        name="student/edit/[id]"
        options={{ headerShown: true, title: 'Edit Student', headerTintColor: Colors.primary }}
      />
      <Stack.Screen
        name="student/[id]"
        options={{ headerShown: true, title: 'Student Details', headerTintColor: Colors.primary }}
      />
      <Stack.Screen
        name="course/[id]"
        options={{ headerShown: true, title: 'Course Details', headerTintColor: Colors.primary }}
      />
      <Stack.Screen
        name="course/enroll"
        options={{ headerShown: true, title: 'Course Enrollment', headerTintColor: Colors.primary }}
      />
      <Stack.Screen
        name="users/index"
        options={{ headerShown: true, title: 'User Management', headerTintColor: Colors.primary }}
      />
      <Stack.Screen
        name="settings"
        options={{ headerShown: true, title: 'Settings', headerTintColor: Colors.primary }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textMuted,
    fontWeight: '600',
  },
});
