import React from 'react';
import { View, Text, ActivityIndicator, Alert } from 'react-native';

import Button from '@/components/primitives/Button';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { CourseWeekQuizSummary } from '@/services/courses';

type WeekQuizSummaryCardProps = {
  quizSummary?: CourseWeekQuizSummary | null;
  loading?: boolean;
  onCreate?: () => Promise<void> | void;
  onManage?: () => Promise<void> | void;
};

function QuizMetaRow({ label, value }: { label: string; value: string | number | null | undefined }) {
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

export default function WeekQuizSummaryCard({ quizSummary, loading, onCreate, onManage }: WeekQuizSummaryCardProps) {
  const { colors } = useThemeTokens();

  const handleCreate = () => {
    if (onCreate) {
      return onCreate();
    }
    Alert.alert('Quiz editor', 'Quiz creation will be available soon.');
  };

  const handleManage = () => {
    if (onManage) {
      return onManage();
    }
    Alert.alert('Quiz editor', 'Quiz management will be available soon.');
  };

  return (
    <View
      style={{
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.borderSubtle,
        backgroundColor: colors.surface,
        padding: 16,
        gap: 12,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 16 }}>Weekly quiz</Text>
        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : quizSummary?.quiz ? (
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: quizSummary.quiz.published ? colors.statusSuccess : colors.borderSubtle,
            }}
          >
            <Text
              style={{
                color: quizSummary.quiz.published ? colors.statusSuccess : colors.textMuted,
                fontWeight: '600',
                fontSize: 12,
              }}
            >
              {quizSummary.quiz.published ? 'Published' : 'Draft'}
            </Text>
          </View>
        ) : null}
      </View>

      {!quizSummary?.quiz ? (
        <View style={{ gap: 8 }}>
          <Text style={{ color: colors.textMuted }}>
            No quiz has been created for this week yet. Creating a draft helps you prepare questions ahead of time and
            publish when ready.
          </Text>
          <Button title="Create quiz" onPress={handleCreate} size="sm" variant="outline" />
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          <View style={{ gap: 4 }}>
            <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{quizSummary.quiz.title}</Text>
            {quizSummary.quiz.description ? (
              <Text style={{ color: colors.textMuted }}>{quizSummary.quiz.description}</Text>
            ) : null}
          </View>
          <View style={{ gap: 4 }}>
            <QuizMetaRow label="Questions" value={quizSummary.question_count} />
            <QuizMetaRow label="Max score" value={quizSummary.max_score} />
            <QuizMetaRow label="Passing score" value={quizSummary.quiz.passing_score} />
            <QuizMetaRow label="Max attempts" value={quizSummary.quiz.max_attempts} />
            <QuizMetaRow
              label="Time limit"
              value={quizSummary.quiz.time_limit_minutes ? `${quizSummary.quiz.time_limit_minutes} min` : 'None'}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="Manage quiz" onPress={handleManage} size="sm" variant="solid" style={{ flex: 1 }} />
            <Button title="Create new" onPress={handleCreate} size="sm" variant="outline" style={{ flex: 1 }} />
          </View>
        </View>
      )}
    </View>
  );
}
