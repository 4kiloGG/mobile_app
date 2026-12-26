import React from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAttendanceList } from '@/hooks/useAttendanceList';
import type { AttendanceListParams, AttendanceResponse } from '@/schemas/attendance';
import { deleteAttendance } from '@/services/attendance';
import { invalidateAttendanceInClient } from '@/services/cache/invalidate-attendance';
import { canUndoAttendance } from '@/utils/attendance-permissions';
import { errorMessage } from '@/utils/error-message';

interface AttendanceRecordListProps {
  params: AttendanceListParams;
  title?: string;
}

/** Staff list of attendance records for one course week or event, with undo. */
export default function AttendanceRecordList({
  params,
  title = 'Attendance records',
}: AttendanceRecordListProps) {
  const { colors } = useThemeTokens();
  const { token, user } = useAuth();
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
      Alert.alert('Undo failed', errorMessage(error, 'Failed to undo attendance.'));
    },
  });

  const confirmUndo = (record: AttendanceResponse) => {
    if (undo.isPending) return;
    Alert.alert('Undo attendance', 'Remove this attendance record?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Undo', style: 'destructive', onPress: () => undo.mutate(record.id) },
    ]);
  };

  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: colors.charcoal, fontWeight: '600', fontSize: 16 }}>{title}</Text>

      {list.loading && list.items.length === 0 ? (
        <ActivityIndicator size="small" color={colors.accent} />
      ) : null}

      {list.error && list.items.length === 0 ? (
        <View style={{ gap: 6 }}>
          <Text style={{ color: colors.danger }}>{list.error.message}</Text>
          <Pressable onPress={() => void list.refresh()} style={{ alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 10 }}>
            <Text style={{ color: colors.accent, fontWeight: '600' }}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {!list.loading && !list.error && list.items.length === 0 ? (
        <Text style={{ color: colors.textMuted }}>No attendance recorded yet.</Text>
      ) : null}

      {list.items.map(record => (
        <View
          key={record.id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingVertical: 8,
            borderBottomWidth: 1,
            borderBottomColor: colors.borderSubtle,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.charcoal, fontWeight: '500' }} numberOfLines={1}>
              {record.student_id}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {record.method === 'qr' ? 'QR scan' : 'Manual'} · {record.timestamp.toLocaleString()}
            </Text>
          </View>
          {canUndoAttendance(record, user?.role) ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => confirmUndo(record)}
              disabled={undo.isPending}
              style={{ paddingVertical: 6, paddingHorizontal: 10 }}
            >
              <Text style={{ color: colors.danger, fontWeight: '600' }}>
                {undo.isPending ? 'Undoing…' : 'Undo'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ))}

      {list.hasMore ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void list.loadMore()}
          disabled={list.loadingMore}
          style={{ alignSelf: 'flex-start', paddingVertical: 6 }}
        >
          <Text style={{ color: colors.accent, fontWeight: '600' }}>
            {list.loadingMore ? 'Loading more…' : 'Load more'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
