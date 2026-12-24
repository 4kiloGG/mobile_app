import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Modal, Alert } from 'react-native';

import Card from '@/components/primitives/Card';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { AttendanceWindowStatus } from '@/services/courses';
import { useAuth } from '@/contexts/AuthContext';
import QRScanner from '@/components/QRScanner';
import { getMyAttendance, markAttendanceQR } from '@/services/attendance';
import { formatAttendanceError } from '@/utils/attendance-errors';

interface AttendanceWindowCardProps {
  status: AttendanceWindowStatus | null;
  summary: string | null;
  range: string | null;
  offeringId?: string | null;
  weekId?: string | null;
  runId?: string | null;
  weekNumber?: number | null;
}

export default function AttendanceWindowCard({
  status,
  summary,
  range,
  runId,
  weekNumber,
}: AttendanceWindowCardProps) {
  const { colors } = useThemeTokens();
  const { token } = useAuth();

  const [loading, setLoading] = useState(false);
  const [present, setPresent] = useState<boolean | null>(null);
  const [runSummary, setRunSummary] = useState<{ present: number; total: number } | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [processing, setProcessing] = useState(false);

  const windowIsOpen = !!status?.window_open && (status.window_state === 'open' || status.window_state == null);
  const resolvedWeekNumber = weekNumber ?? status?.week?.week.week_number ?? null;

  const refreshPresence = useCallback(async () => {
    if (!token || (!runId && resolvedWeekNumber == null)) {
      setPresent(null);
      setRunSummary(null);
      return;
    }
    try {
      setLoading(true);
      const data = await getMyAttendance(token, runId ?? undefined);
      const matchedRun = runId
        ? data.runs.find(r => r.run_id === runId) ?? data.runs[0]
        : data.runs[0];
      if (!matchedRun) {
        setPresent(null);
        setRunSummary(null);
        return;
      }
      setRunSummary({ present: matchedRun.present_count, total: matchedRun.week_count });
      if (resolvedWeekNumber != null) {
        const wk = matchedRun.weeks.find(w => w.week_number === resolvedWeekNumber);
        setPresent(Boolean(wk?.present));
      } else {
        setPresent(null);
      }
    } catch {
      // soft fail; keep UI readable
      setPresent(null);
      setRunSummary(null);
    } finally {
      setLoading(false);
    }
  }, [token, runId, resolvedWeekNumber]);

  useEffect(() => {
    void refreshPresence();
  }, [refreshPresence]);

  const onScan = useCallback(
    async (data: string) => {
      if (!token) return;
      setProcessing(true);
      try {
        await markAttendanceQR(token, data);
        setShowScanner(false);
        setPresent(true);
        void refreshPresence();
      } catch (err: any) {
        const { title, message } = formatAttendanceError(err);
        Alert.alert(title, message);
      } finally {
        setProcessing(false);
      }
    },
    [token, refreshPresence]
  );

  if (!status) {
    return null;
  }

  return (
    <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
      <View style={{ gap: 8 }}>
        <Text style={{ color: colors.charcoal, fontWeight: '600' }}>Attendance Window</Text>
        {summary ? <Text style={{ color: colors.textMuted }}>{summary}</Text> : null}
        {range ? <Text style={{ color: colors.textMuted }}>{range}</Text> : null}

        {loading ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <ActivityIndicator size="small" color={colors.textMuted} />
            <Text style={{ color: colors.textMuted }}>Checking your status…</Text>
          </View>
        ) : (
          <>
            {present != null ? (
              <Text style={{ color: present ? colors.primary : colors.textMuted, fontWeight: '600', marginTop: 4 }}>
                Your status this week: {present ? 'Present' : 'Not marked yet'}
              </Text>
            ) : null}
            {runSummary && runSummary.total > 0 ? (
              <Text style={{ color: colors.textMuted }}>
                Attended {runSummary.present} of {runSummary.total} held weeks
              </Text>
            ) : null}
          </>
        )}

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
