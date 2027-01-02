import React from 'react';
import { View, Text } from 'react-native';

import Card from '@/components/primitives/Card';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { CourseOfferingDetail } from '@/services/courses';
import { formatCheckInRule, formatMeeting } from '@/utils/class-times';

interface OfferingSummaryCardProps {
  offering: CourseOfferingDetail;
}

export default function OfferingSummaryCard({ offering }: OfferingSummaryCardProps) {
  const { colors } = useThemeTokens();

  return (
    <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ color: colors.charcoal, fontWeight: '600', fontSize: 16 }}>
          {offering.label ?? 'Course Schedule'}
        </Text>
        <Text style={{ color: colors.textMuted }}>
          {formatMeeting(offering)}
        </Text>
        {offering.cohort ? (
          <Text style={{ color: colors.textMuted }}>Cohort: {offering.cohort}</Text>
        ) : null}
        <Text style={{ color: colors.textMuted }}>
          {formatCheckInRule(offering.release_offset_minutes, offering.attendance_window_minutes)}
        </Text>
        {typeof offering.upcoming_week_number === 'number' ? (
          <Text style={{ color: colors.textMuted }}>
            Upcoming week: {offering.upcoming_week_number}
            {offering.total_weeks ? ` of ${offering.total_weeks}` : ''}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}
