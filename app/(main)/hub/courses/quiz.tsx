import React from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useWeekQuiz } from '@/hooks/useWeekQuiz';
import type { QuizAnswer, QuizQuestion } from '@/schemas/quizzes';
import { errorMessage } from '@/utils/error-message';

const LOAD_ERRORS: Record<string, string> = {
  week_not_released: "This week isn't released yet.",
  course_week_quiz_not_found: 'This week has no quiz.',
  not_enrolled: 'Register for this course to take its quiz.',
};
const SUBMIT_ERRORS: Record<string, string> = {
  quiz_already_passed: 'You have already passed this quiz.',
  attempt_limit_reached: 'You have no attempts left.',
};

export default function WeekQuizScreen() {
  const { weekId } = useLocalSearchParams<{ weekId: string }>();
  const { colors } = useThemeTokens();
  const { quiz, attempts, answers, setAnswer, complete, canAttempt, submit, submitting } = useWeekQuiz(weekId ?? '');

  const handleSubmit = async () => {
    try {
      const attempt = await submit();
      if (!attempt) return;
      Alert.alert(attempt.passed ? 'Passed' : 'Not passed', `You scored ${attempt.score} of ${attempt.max_score}.`);
    } catch (e) {
      const message = errorMessage(e, 'Please try again.');
      Alert.alert('Not submitted', SUBMIT_ERRORS[message] ?? `${message}\n\nYour answers are still here.`);
    }
  };

  if (!quiz.data) {
    const message = errorMessage(quiz.error, 'Failed to load the quiz.');
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.bg }}>
        {quiz.error ? (
          <LoadError message={LOAD_ERRORS[message] ?? message} onRetry={() => void quiz.refetch()} />
        ) : (
          <ActivityIndicator />
        )}
      </View>
    );
  }

  const { quiz: info, questions, remaining_attempts, max_attempts } = quiz.data;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 72 }}
      keyboardShouldPersistTaps="handled"
    >
      <Typography variant="headingLg">{info.title}</Typography>
      {info.description ? <Typography variant="bodySm">{info.description}</Typography> : null}
      <Typography variant="bodySmMuted">
        Pass mark: {info.passing_score} · Attempts left: {remaining_attempts} of {max_attempts}
      </Typography>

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
            disabled={!complete || submitting}
            onPress={() => void handleSubmit()}
          />
        </>
      ) : null}

      {attempts.error && !attempts.data ? (
        <LoadError message="Failed to load your attempts." onRetry={() => void attempts.refetch()} />
      ) : null}
      {attempts.data?.length ? (
        <Card padded style={{ gap: 8 }}>
          <Typography variant="headingSm">Your attempts</Typography>
          {attempts.data.map(attempt => (
            <Typography key={attempt.attempt_id} variant="bodySm">
              {`Attempt ${attempt.attempt_number}: ${attempt.score} of ${attempt.max_score} (${attempt.passed ? 'passed' : 'not passed'})`}
            </Typography>
          ))}
        </Card>
      ) : null}
    </ScrollView>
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
    <Card padded style={{ gap: 8 }}>
      <Typography variant="body">{`${number}. ${question.prompt}`}</Typography>
      {several ? <Typography variant="bodySmMuted">Choose all that apply.</Typography> : null}
      {question.question_type === 'short_answer' ? (
        <TextInput
          accessibilityLabel={`Answer to question ${number}`}
          value={typeof answer === 'string' ? answer : ''}
          onChangeText={onAnswer}
          editable={!disabled}
          placeholder="Your answer"
          placeholderTextColor={colors.textMuted}
          style={{ borderColor: colors.borderSubtle, borderWidth: 1, borderRadius: 8, padding: 10, color: colors.charcoal }}
        />
      ) : (
        question.options.map(option => {
          const selected = several ? chosen.includes(option) : answer === option;
          return (
            <Pressable
              key={option}
              accessibilityRole={several ? 'checkbox' : 'radio'}
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => choose(option)}
              style={{
                minHeight: 44,
                justifyContent: 'center',
                padding: 10,
                borderRadius: 8,
                borderWidth: selected ? 2 : 1,
                borderColor: selected ? colors.primary : colors.borderSubtle,
              }}
            >
              <Typography variant="bodySm">{option}</Typography>
            </Pressable>
          );
        })
      )}
    </Card>
  );
}
