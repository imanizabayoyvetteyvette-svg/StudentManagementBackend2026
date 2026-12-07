import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import {
  DEFAULT_API_BASE_URL,
  getApiErrorMessage,
  getCurrentApiBaseUrl,
  getSwaggerDocsUrl,
  setCustomApiBaseUrl,
  systemApi,
} from '@/services/api';
import type { SystemInfo } from '@/types';

export default function SettingsScreen() {
  const { isAdmin, token } = useAuth();
  const [apiUrl, setApiUrl] = useState(getCurrentApiBaseUrl());
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [sysInfo, setSysInfo] = useState<SystemInfo | null>(null);

  useEffect(() => {
    if (isAdmin && token) {
      systemApi
        .getInfo()
        .then(setSysInfo)
        .catch(() => setSysInfo(null));
    }
  }, [isAdmin, token]);

  const handleSaveAndTest = async () => {
    setStatus(null);
    setTesting(true);
    try {
      const normalized = await setCustomApiBaseUrl(apiUrl);
      setApiUrl(normalized);
      const res = await systemApi.health();
      setStatus({
        type: 'ok',
        text: `Connected to ${res.service} (${res.status}) at ${normalized}`,
      });
    } catch (err) {
      setStatus({
        type: 'err',
        text: getApiErrorMessage(err, 'Failed to reach FastAPI health endpoint.'),
      });
    } finally {
      setTesting(false);
    }
  };

  const handleResetDefault = async () => {
    const resetUrl = await setCustomApiBaseUrl(null);
    setApiUrl(resetUrl);
    setStatus({ type: 'ok', text: `Reset to default URL: ${DEFAULT_API_BASE_URL}` });
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>API Server Configuration</Text>
        <Text style={styles.helperText}>
          On a physical Android phone, use your computer LAN IP (for example http://172.23.166.194:8000/api), never localhost.
        </Text>

        {status ? (
          <Text style={status.type === 'ok' ? styles.okBox : styles.errBox}>{status.text}</Text>
        ) : null}

        <AppInput
          label="Backend API Base URL"
          value={apiUrl}
          onChangeText={setApiUrl}
          autoCapitalize="none"
          keyboardType="url"
          placeholder="http://172.23.166.194:8000/api"
        />

        <View style={styles.btnRow}>
          <AppButton
            title="Save & Test"
            onPress={handleSaveAndTest}
            loading={testing}
            style={{ flex: 1 }}
          />
          <AppButton
            title="Reset"
            variant="outline"
            onPress={handleResetDefault}
            style={{ flex: 1 }}
          />
        </View>

        <Text style={styles.metaLabel}>Swagger Documentation URL</Text>
        <Text style={styles.metaValue}>{getSwaggerDocsUrl()}</Text>
      </View>

      {isAdmin && sysInfo ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>System & MySQL Information (Admin)</Text>
          <View style={styles.kvRow}>
            <Text style={styles.metaLabel}>Application</Text>
            <Text style={styles.metaValue}>{sysInfo.app_name} v{sysInfo.app_version}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.metaLabel}>Database</Text>
            <Text style={styles.metaValue}>
              {sysInfo.database_dialect} · {sysInfo.database_name} ({sysInfo.database_connected ? 'Connected' : 'Offline'})
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.metaLabel}>Users (Admin / Teacher / Student)</Text>
            <Text style={styles.metaValue}>
              {sysInfo.total_users} ({sysInfo.total_admins} / {sysInfo.total_teachers} / {sysInfo.total_student_users})
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.metaLabel}>Students / Courses / Enrollments</Text>
            <Text style={styles.metaValue}>
              {sysInfo.total_student_records} / {sysInfo.total_courses} / {sysInfo.total_enrollments}
            </Text>
          </View>
        </View>
      ) : null}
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 8,
  },
  helperText: {
    fontSize: 13,
    color: Colors.textMuted,
    marginBottom: 14,
    lineHeight: 18,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  okBox: {
    backgroundColor: Colors.successLight,
    color: Colors.success,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  errBox: {
    backgroundColor: Colors.dangerLight,
    color: Colors.danger,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  kvRow: {
    marginTop: 8,
  },
  metaLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 6,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 2,
  },
});
