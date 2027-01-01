import React from 'react';
import { Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useWeekQuiz } from '@/hooks/useWeekQuiz';
import type { QuizAnswer, QuizQuestion } from '@/schemas/quizzes';
import { errorMessage } from '@/utils/error-message';
import { formatPassMark, formatScore } from '@/utils/quiz-score';

const LOAD_ERRORS: Record<string, string> = {
  week_not_released: "This week isn't released yet.",
  course_week_quiz_not_found: 'This week has no quiz.',
  not_enrolled: 'Register for this course to take its quiz.',
};
const SUBMIT_ERRORS: Record<string, string> = {
  quiz_already_passed: 'You have already passed this quiz.',
  attempt_limit_reached: 'You have no attempts left.',
};

function isAnswered(answer: QuizAnswer | undefined): boolean {
  if (Array.isArray(answer)) return answer.length > 0;
  return typeof answer === 'string' && answer.trim().length > 0;
}

export default function WeekQuizScreen() {
  const { weekId } = useLocalSearchParams<{ weekId: string }>();
  const router = useRouter();
  const { colors, spacing } = useThemeTokens();
  const { quiz, attempts, answers, setAnswer, complete, canAttempt, submit, submitting } = useWeekQuiz(weekId ?? '');
  const backHandler = typeof router?.back === 'function' ? () => router.back() : undefined;

  const handleSubmit = async () => {
    try {
      const attempt = await submit();
      if (!attempt) return;
      Alert.alert(attempt.passed ? 'Passed' : 'Not passed', `You scored ${formatScore(attempt.score, attempt.max_score)}.`);
    } catch (e) {
      const message = errorMessage(e, 'Please try again.');
      Alert.alert('Not submitted', SUBMIT_ERRORS[message] ?? `${message}\n\nYour answers are still here.`);
    }
  };

  if (!quiz.data) {
    const message = errorMessage(quiz.error, 'Failed to load the quiz.');
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <ProfessionalHeader
          title="Week Quiz"
          subtitle="Check your understanding"
          icon="help-circle-outline"
          onBack={backHandler}
        />
        <View style={{ flex: 1, padding: spacing[4], justifyContent: quiz.error ? 'center' : 'flex-start' }}>
          {quiz.error ? (
            <LoadError message={LOAD_ERRORS[message] ?? message} onRetry={() => void quiz.refetch()} />
          ) : (
            <ListSkeleton count={3} />
          )}
        </View>
      </View>
    );
  }

  const { quiz: info, questions, remaining_attempts, max_attempts } = quiz.data;
  const answeredCount = questions.filter(q => isAnswered(answers[q.id])).length;
  const totalPoints = questions.reduce((sum, q) => sum + q.points, 0);
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title={info.title}
        subtitle={`${formatPassMark(info.passing_score, totalPoints)} · Attempts left: ${remaining_attempts} of ${max_attempts}`}
        icon="help-circle-outline"
        onBack={backHandler}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing[4], gap: spacing[4], paddingBottom: 112 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {info.description ? (
          <Typography variant="bodySm" style={{ color: colors.charcoal }}>
            {info.description}
          </Typography>
        ) : null}

        {canAttempt && questions.length > 0 ? (
          <Card padded style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="bodySm" style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
                {`Answered ${answeredCount} of ${questions.length}`}
              </Typography>
              <Typography variant="bodyXs" style={{ color: colors.textMuted }}>
                {`${progressPct}%`}
              </Typography>
            </View>
            <View
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: questions.length, now: answeredCount }}
              style={{
                height: 6,
                borderRadius: 3,
                backgroundColor: colors.borderSubtle,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: '100%',
                  width: `${progressPct}%`,
                  backgroundColor: colors.primary,
                  borderRadius: 3,
                }}
              />
            </View>
          </Card>
        ) : null}

        {canAttempt ? (
          <>
            {questions.map((question, index) => (
              <QuestionCard
                key={question.id}
                number={index + 1}
                question={question}
                answer={answers[question.id]}
                disabled={submitting}
                onAnswer={answer => setAnswer(question.id, answer)}
              />
            ))}
            <Button
              title={submitting ? 'Submitting…' : 'Submit'}
              loading={submitting}
              fullWidth
              disabled={!complete || submitting}
              onPress={() => void handleSubmit()}
            />
          </>
        ) : null}

        {attempts.error && !attempts.data ? (
          <LoadError message="Failed to load your attempts." onRetry={() => void attempts.refetch()} />
        ) : null}

        {attempts.data?.length ? (
          <Card padded style={{ gap: 10 }}>
            <Typography variant="headingSm">Your attempts</Typography>
            {attempts.data.map(attempt => (
              <View
                key={attempt.attempt_id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <Typography variant="bodySm" style={{ flex: 1 }}>
                  {`Attempt ${attempt.attempt_number}: ${formatScore(attempt.score, attempt.max_score)}`}
                </Typography>
                <StatusBadge
                  label={attempt.passed ? 'Passed' : 'Not passed'}
                  tone={attempt.passed ? 'success' : 'warning'}
                />
              </View>
            ))}
          </Card>
        ) : null}
      </ScrollView>
    </View>
  );
}

interface QuestionCardProps {
  number: number;
  question: QuizQuestion;
  answer: QuizAnswer | undefined;
  disabled: boolean;
  onAnswer: (answer: QuizAnswer) => void;
}

function QuestionCard({ number, question, answer, disabled, onAnswer }: QuestionCardProps) {
  const { colors } = useThemeTokens();
  const several = question.question_type === 'multi_select';
  const chosen = Array.isArray(answer) ? answer : [];

  const choose = (option: string) => {
    if (!several) onAnswer(option);
    else onAnswer(chosen.includes(option) ? chosen.filter(o => o !== option) : [...chosen, option]);
  };

  return (
    <Card padded style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <Typography variant="body" style={{ flex: 1, fontFamily: 'Inter_600SemiBold' }}>
          {`${number}. ${question.prompt}`}
        </Typography>
        <StatusBadge
          label={`${question.points} ${question.points === 1 ? 'pt' : 'pts'}`}
          tone="neutral"
        />
      </View>

      {several ? <Typography variant="bodySmMuted">Choose all that apply.</Typography> : null}

      {question.question_type === 'short_answer' ? (
        <TextInput
          accessibilityLabel={`Answer to question ${number}`}
          value={typeof answer === 'string' ? answer : ''}
          onChangeText={onAnswer}
          editable={!disabled}
          placeholder="Your answer"
          placeholderTextColor={colors.textPlaceholder}
          style={{
            minHeight: 48,
            borderColor: colors.borderSubtle,
            borderWidth: 1,
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: 10,
            color: colors.charcoal,
            backgroundColor: colors.surfaceAlt,
          }}
        />
      ) : (
        question.options.map(option => {
          const selected = several ? chosen.includes(option) : answer === option;
          const iconName = several
            ? selected
              ? 'checkbox'
              : 'square-outline'
            : selected
              ? 'radio-button-on'
              : 'radio-button-off';
          return (
            <Pressable
              key={option}
              accessibilityRole={several ? 'checkbox' : 'radio'}
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => choose(option)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                minHeight: 48,
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderRadius: 10,
                borderWidth: selected ? 2 : 1,
                borderColor: selected ? colors.primary : colors.borderSubtle,
                backgroundColor: selected ? colors.primary + '14' : colors.surfaceElevated,
              }}
            >
              <Ionicons name={iconName} size={20} color={selected ? colors.primary : colors.textMuted} />
              <Typography variant="bodySm" style={{ flex: 1, color: colors.charcoal }}>
                {option}
              </Typography>
            </Pressable>
          );
        })
      )}
    </Card>
  );
}
