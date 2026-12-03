import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/services/api';

export default function LoginScreen() {
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    clearSessionNotice();
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid login credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.brandBox}>
          <View style={styles.iconCircle}>
            <Ionicons name="school" size={34} color="#FFFFFF" />
          </View>
          <Text style={styles.title}>Student Management</Text>
          <Text style={styles.subtitle}>
            Sign in to access students, courses, and academic records
          </Text>
        </View>

        <View style={styles.card}>
          {sessionNotice ? <Text style={styles.noticeText}>{sessionNotice}</Text> : null}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <AppInput
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="admin@school.edu"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <AppInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            isPassword
          />

          <AppButton title="Sign In" onPress={handleLogin} loading={loading} style={{ marginTop: 6 }} />

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>New to the portal? </Text>
            <Link href="/(auth)/register" style={styles.linkText}>
              Create account
            </Link>
          </View>

          <TouchableOpacity
            style={styles.serverLink}
            onPress={() => router.push('/settings')}>
            <Ionicons name="server-outline" size={15} color={Colors.primary} />
            <Text style={styles.serverLinkText}>Configure API Server URL</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  brandBox: {
    alignItems: 'center',
    marginBottom: 28,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noticeText: {
    backgroundColor: Colors.warningLight,
    color: Colors.warning,
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    backgroundColor: Colors.dangerLight,
    color: Colors.danger,
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
    fontSize: 13,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  footerText: {
    color: Colors.textMuted,
    fontSize: 14,
  },
  linkText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  serverLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  serverLinkText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
});
