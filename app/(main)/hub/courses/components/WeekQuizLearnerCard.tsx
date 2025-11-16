import React from 'react';
import { View, Text } from 'react-native';

import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { CourseWeekQuizSummary } from '@/services/courses';

interface WeekQuizLearnerCardProps {
  summary: CourseWeekQuizSummary;
  weekNumber: number;
  onPress?: () => void;
  disabled?: boolean;
  attemptsLabel?: string | null;
}

function MetaRow({ label, value }: { label: string; value: string | number | null | undefined }) {
  const { colors } = useThemeTokens();
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={{ color: colors.textMuted }}>{label}</Text>
      <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{value}</Text>
    </View>
  );
}

export default function WeekQuizLearnerCard({ summary, weekNumber, onPress, disabled, attemptsLabel }: WeekQuizLearnerCardProps) {
  const { colors } = useThemeTokens();
  const quiz = summary.quiz;
  if (!quiz) {
    return null;
  }

  return (
    <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1, gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 16 }}>
            Week {weekNumber} Quiz
          </Text>
          {quiz.description ? <Text style={{ color: colors.textMuted }}>{quiz.description}</Text> : null}
        </View>
        {attemptsLabel ? (
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: colors.surfaceAlt,
            }}
          >
            <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>{attemptsLabel}</Text>
          </View>
        ) : null}
      </View>

      <View style={{ gap: 4 }}>
        <MetaRow label="Questions" value={summary.question_count} />
        <MetaRow label="Max score" value={summary.max_score} />
        <MetaRow label="Passing score" value={quiz.passing_score} />
        <MetaRow label="Max attempts" value={quiz.max_attempts} />
        <MetaRow label="Time limit" value={quiz.time_limit_minutes ? `${quiz.time_limit_minutes} min` : 'None'} />
      </View>

      <Button
        title={disabled ? 'All attempts used' : 'Open quiz'}
        onPress={onPress}
        disabled={disabled}
        variant={disabled ? 'outline' : 'solid'}
      />
    </Card>
  );
}
