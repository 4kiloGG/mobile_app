import React from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Typography } from '@/components/primitives/Typography';
import { useToast } from '@/components/primitives/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAttendanceList } from '@/hooks/useAttendanceList';
import type { AttendanceListParams, AttendanceResponse } from '@/schemas/attendance';
import { deleteAttendance } from '@/services/attendance';
import { invalidateAttendanceInClient } from '@/services/cache/invalidate-attendance';
import { spacing } from '@/theme/spacing';
import { canUndoAttendance } from '@/utils/attendance-permissions';
import { formatAttendanceError } from '@/utils/attendance-errors';

interface AttendanceRecordListProps {
  params: AttendanceListParams;
  title?: string;
}

/** The student's name and member id; older servers send only the student id. */
function studentLabel(record: AttendanceResponse): string {
  return [record.student_name, record.member_id].filter(Boolean).join(' · ') || record.student_id;
}

/** Staff list of attendance records for one course week or event, with undo. */
export default function AttendanceRecordList({
  params,
  title = 'Attendance records',
}: AttendanceRecordListProps) {
  const { colors } = useThemeTokens();
  const { token, user } = useAuth();
  const { show } = useToast();
  const client = useQueryClient();
  const list = useAttendanceList(params);

  const undo = useMutation({
    mutationFn: (recordId: string) => {
      if (!token) throw new Error('Not authenticated');
      return deleteAttendance(recordId, token);
    },
    onSuccess: () => {
      invalidateAttendanceInClient(client);
    },
    onError: error => {
      show(formatAttendanceError(error).message, 'error');
    },
  });

  const confirmUndo = (record: AttendanceResponse) => {
    if (undo.isPending) return;
    Alert.alert('Undo attendance', `Remove the attendance record for ${studentLabel(record)}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Undo', style: 'destructive', onPress: () => undo.mutate(record.id) },
    ]);
  };

  return (
    <View style={{ gap: spacing[2] }}>
      <Typography variant="headingSm">{title}</Typography>

      {list.loading && list.items.length === 0 ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : null}

      {list.error && list.items.length === 0 ? (
        <View style={{ gap: spacing[1.5] }}>
          <Typography variant="bodySm" style={{ color: colors.danger }}>{list.error.message}</Typography>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try loading attendance records again"
            onPress={() => void list.refresh()}
            style={{ alignSelf: 'flex-start', minHeight: spacing[11], justifyContent: 'center', paddingHorizontal: spacing[2.5] }}
          >
            <Typography variant="bodySm" style={{ color: colors.primary, fontWeight: '600' }}>Try again</Typography>
          </Pressable>
        </View>
      ) : null}

      {!list.loading && !list.error && list.items.length === 0 ? (
        <Typography variant="bodySm" style={{ color: colors.textMuted }}>No attendance recorded yet.</Typography>
      ) : null}

      {list.items.map(record => (
        <View
          key={record.id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing[2],
            paddingVertical: spacing[2],
            borderBottomWidth: 1,
            borderBottomColor: colors.borderSubtle,
          }}
        >
          <View style={{ flex: 1 }}>
            <Typography variant="bodySm" numberOfLines={1}>{studentLabel(record)}</Typography>
            <Typography variant="bodyXs">
              {record.method === 'qr' ? 'QR scan' : 'Manual'} · {record.timestamp.toLocaleString()}
            </Typography>
          </View>
          {canUndoAttendance(record, user?.role) ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Undo attendance for ${studentLabel(record)}`}
              onPress={() => confirmUndo(record)}
              disabled={undo.isPending}
              style={{ minHeight: spacing[11], justifyContent: 'center', paddingHorizontal: spacing[2.5] }}
            >
              <Typography variant="bodySm" style={{ color: colors.danger, fontWeight: '600' }}>
                {undo.isPending && undo.variables === record.id ? 'Undoing…' : 'Undo'}
              </Typography>
            </Pressable>
          ) : null}
        </View>
      ))}

      {list.hasMore ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Load more attendance records"
          onPress={() => void list.loadMore()}
          disabled={list.loadingMore}
          style={{ alignSelf: 'flex-start', minHeight: spacing[11], justifyContent: 'center' }}
        >
          <Typography variant="bodySm" style={{ color: colors.primary, fontWeight: '600' }}>
            {list.loadingMore ? 'Loading more…' : 'Load more'}
          </Typography>
        </Pressable>
      ) : null}
    </View>
  );
}
