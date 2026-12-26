import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import AttendanceRecordList from '@/components/composite/attendance/AttendanceRecordList';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useEventAttendees } from '@/hooks/useEventAttendees';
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
    <View style={{ paddingHorizontal: 20, marginBottom: 24, gap: 12 }}>
      <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 16 }}>
        Attendees ({rows.length})
      </Text>

      {attendees.isLoading ? (
        <ActivityIndicator size="small" color={colors.accent} />
      ) : attendees.error ? (
        <View style={{ gap: 6 }}>
          <Text style={{ color: colors.danger }}>
            {errorMessage(attendees.error, 'Failed to load attendees.')}
          </Text>
          <Pressable onPress={() => void attendees.refetch()} style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
            <Text style={{ color: colors.accent, fontWeight: '600' }}>Try again</Text>
          </Pressable>
        </View>
      ) : rows.length === 0 ? (
        <Text style={{ color: colors.textMuted }}>No one has checked in yet.</Text>
      ) : (
        rows.map((attendee, index) => (
          <View
            key={`${attendee.name}-${attendee.timestamp}-${index}`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              paddingVertical: 6,
              borderBottomWidth: 1,
              borderBottomColor: colors.borderSubtle,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.charcoal, fontWeight: '500' }}>
                {attendee.name || 'Student'}
                {attendee.batch_year != null ? ` · Batch ${attendee.batch_year}` : ''}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                {attendee.method === 'qr' ? 'QR scan' : 'Manual'} · {new Date(attendee.timestamp).toLocaleString()}
              </Text>
            </View>
          </View>
        ))
      )}

      <AttendanceRecordList params={{ event_id: eventId }} title="Attendance records" />
    </View>
  );
}
