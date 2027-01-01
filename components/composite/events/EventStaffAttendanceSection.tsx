import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import AttendanceRecordList from '@/components/composite/attendance/AttendanceRecordList';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useEventAttendees } from '@/hooks/useEventAttendees';
import { spacing } from '@/theme/spacing';
import { errorMessage } from '@/utils/error-message';

interface EventStaffAttendanceSectionProps {
  eventId: string;
}

/** Staff view of an event: who checked in (`GET /events/{id}/attendees`) and undoable records. */
export default function EventStaffAttendanceSection({ eventId }: EventStaffAttendanceSectionProps) {
  const { colors } = useThemeTokens();
  const attendees = useEventAttendees(eventId);
  const rows = attendees.data ?? [];

  return (
    <View style={{ paddingHorizontal: spacing[5], marginBottom: spacing[6], gap: spacing[3] }}>
      <Typography variant="headingSm">Attendees ({rows.length})</Typography>

      {attendees.isLoading ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : attendees.error ? (
        <View style={{ gap: spacing[1.5] }}>
          <Typography variant="bodySm" style={{ color: colors.danger }}>
            {errorMessage(attendees.error, 'Failed to load attendees.')}
          </Typography>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try loading attendees again"
            onPress={() => void attendees.refetch()}
            style={{ alignSelf: 'flex-start', minHeight: spacing[11], justifyContent: 'center' }}
          >
            <Typography variant="bodySm" style={{ color: colors.primary, fontWeight: '600' }}>Try again</Typography>
          </Pressable>
        </View>
      ) : rows.length === 0 ? (
        <Typography variant="bodySm" style={{ color: colors.textMuted }}>No one has checked in yet.</Typography>
      ) : (
        rows.map((attendee, index) => (
          <View
            key={`${attendee.name}-${attendee.timestamp}-${index}`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing[2],
              paddingVertical: spacing[1.5],
              borderBottomWidth: 1,
              borderBottomColor: colors.borderSubtle,
            }}
          >
            <View style={{ flex: 1 }}>
              <Typography variant="bodySm">
                {attendee.name || 'Student'}
                {attendee.batch_year != null ? ` · Batch ${attendee.batch_year}` : ''}
              </Typography>
              <Typography variant="bodyXs">
                {attendee.method === 'qr' ? 'QR scan' : 'Manual'} · {new Date(attendee.timestamp).toLocaleString()}
              </Typography>
            </View>
          </View>
        ))
      )}

      <AttendanceRecordList params={{ event_id: eventId }} title="Attendance records" />
    </View>
  );
}
