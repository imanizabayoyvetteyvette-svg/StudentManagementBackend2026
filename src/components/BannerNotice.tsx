import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors } from '@/constants/Colors';

interface BannerNoticeProps {
  type: 'success' | 'error' | 'info';
  message: string;
  onDismiss?: () => void;
}

export function BannerNotice({ type, message, onDismiss }: BannerNoticeProps) {
  const palette =
    type === 'success'
      ? { bg: Colors.successLight, fg: Colors.success, icon: 'checkmark-circle' as const }
      : type === 'error'
        ? { bg: Colors.dangerLight, fg: Colors.danger, icon: 'alert-circle' as const }
        : { bg: Colors.primaryLight, fg: Colors.primaryDark, icon: 'information-circle' as const };

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <Ionicons name={palette.icon} size={18} color={palette.fg} style={{ marginRight: 8 }} />
      <Text style={[styles.text, { color: palette.fg }]}>{message}</Text>
      {onDismiss ? (
        <TouchableOpacity onPress={onDismiss} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close" size={18} color={palette.fg} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
});
