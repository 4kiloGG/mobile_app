import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Modal, Alert } from 'react-native';

import Card from '@/components/primitives/Card';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { AttendanceWindowStatus } from '@/services/courses';
import { useAuth } from '@/contexts/AuthContext';
import QRScanner from '@/components/QRScanner';
import { listAttendance, markAttendanceQR } from '@/services/attendance';

interface AttendanceWindowCardProps {
  status: AttendanceWindowStatus | null;
  summary: string | null;
  range: string | null;
  offeringId?: string | null;
  weekId?: string | null;
}

export default function AttendanceWindowCard({ status, summary, range, offeringId, weekId }: AttendanceWindowCardProps) {
  const { colors } = useThemeTokens();
  const { token } = useAuth();

  const [loading, setLoading] = useState(false);
  const [present, setPresent] = useState<boolean | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [processing, setProcessing] = useState(false);

  const windowIsOpen = !!status?.window_open && (status.window_state === 'open' || status.window_state == null);

  const refreshPresence = useCallback(async () => {
    if (!token || !offeringId || !weekId) {
      setPresent(null);
      return;
    }
    try {
      setLoading(true);
      const items = await listAttendance(token, { course_offering_id: offeringId, week_id: weekId });
      setPresent(items.length > 0);
    } catch (e) {
      // soft fail; keep UI readable
      setPresent(null);
    } finally {
      setLoading(false);
    }
  }, [token, offeringId, weekId]);

  useEffect(() => {
    void refreshPresence();
  }, [refreshPresence]);

  const onScan = useCallback(async (data: string) => {
    if (!token) return;
    setProcessing(true);
    try {
      await markAttendanceQR(token, data);
      setShowScanner(false);
      setPresent(true);
    } catch (err: any) {
      const msg = err?.message || 'Failed to mark attendance';
      Alert.alert('Attendance', msg);
    } finally {
      setProcessing(false);
    }
  }, [token]);

  if (!status) {
    return null;
  }

  return (
    <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
      <View style={{ gap: 8 }}>
        <Text style={{ color: colors.charcoal, fontWeight: '600' }}>Attendance Window</Text>
        {summary ? <Text style={{ color: colors.textMuted }}>{summary}</Text> : null}
        {range ? <Text style={{ color: colors.textMuted }}>{range}</Text> : null}

        {weekId ? (
          <View style={{ marginTop: 4 }}>
            {loading ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ActivityIndicator size="small" color={colors.textMuted} />
                <Text style={{ color: colors.textMuted }}>Checking your status…</Text>
              </View>
            ) : present != null ? (
              <Text style={{ color: present ? colors.primary : colors.textMuted, fontWeight: '600' }}>
                Your status this week: {present ? 'Present' : 'Not marked yet'}
              </Text>
            ) : null}
          </View>
        ) : null}

        {windowIsOpen ? (
          <TouchableOpacity
            onPress={() => setShowScanner(true)}
            style={{ alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.accent }}
          >
            <Text style={{ color: colors.bg, fontWeight: '700' }}>Scan to mark attendance</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <Modal visible={showScanner} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setShowScanner(false)}>
        <QRScanner onScan={onScan} onClose={() => setShowScanner(false)} isScanning={!processing} />
      </Modal>
    </Card>
  );
}
