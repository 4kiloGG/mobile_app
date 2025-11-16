import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/primitives/Toast';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import type { QuizAttemptSubmitRequest, WeekQuizLearnerResponse } from '@/services/courses';
import { getWeekQuizLearner, submitWeekQuizAttempt } from '@/services/courses';

type Params = {
  weekId?: string;
  quizId?: string;
  weekNumber?: string;
  courseId?: string;
  offeringId?: string;
};

type AnswerState = Record<string, string | string[]>;

type Question = WeekQuizLearnerResponse['questions'][number];

type StoredAttemptProgress = {
  quiz_id: string;
  attempt_number: number;
  answers: AnswerState;
  started_at: string | null;
};

type OptionGroupProps = {
  value: string | string[] | undefined;
  onChange: (value: string | string[]) => void;
};

export default function WeekQuizScreen() {
  const params = useLocalSearchParams<Params>();
  const { weekId, weekNumber } = params;
  const router = useRouter();
  const { token, user } = useAuth();
  const { show } = useToast();
  const { colors } = useThemeTokens();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<WeekQuizLearnerResponse | null>(null);
  const [answers, setAnswers] = useState<AnswerState>({});
  const [submitting, setSubmitting] = useState(false);
  const [attemptStarted, setAttemptStarted] = useState(false);
  const [attemptStartedAt, setAttemptStartedAt] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [autoSubmitting, setAutoSubmitting] = useState(false);

  const headerTitle = useMemo(() => {
    const wk = weekNumber ?? '0';
    return `Week ${wk} quiz`;
  }, [weekNumber]);

  const totalPoints = useMemo(() => {
    if (!quiz) return 0;
    return quiz.questions.reduce((sum, question) => sum + (question.points ?? 0), 0);
  }, [quiz]);

  const countdownLabel = useMemo(() => {
    if (countdown === null) {
      return null;
    }
    const minutes = Math.floor(countdown / 60);
    const seconds = countdown % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, [countdown]);

  const canSubmit = useMemo(() => {
    if (!quiz) return false;
    if (quiz.status === 'passed') {
      return false;
    }
    return quiz.remaining_attempts > 0;
  }, [quiz]);

  const showQuestions = attemptStarted && canSubmit;

  const unansweredQuestionIds = useMemo(() => {
    if (!quiz || !showQuestions) {
      return [] as string[];
    }
    return quiz.questions
      .filter((question) => {
        const value = answers[question.id];
        if (question.question_type === 'multi_select') {
          return !Array.isArray(value) || value.length === 0;
        }
        if (typeof value !== 'string') {
          return true;
        }
        return value.trim().length === 0;
      })
      .map((question) => question.id);
  }, [answers, quiz, showQuestions]);

  const attemptOrdinal = quiz?.attempt_number ?? 1;
  const attemptLabel = quiz
    ? `Attempt ${Math.min(Math.max(attemptOrdinal, 1), quiz.max_attempts)} of ${quiz.max_attempts}`
    : null;
  const timerCritical = countdown !== null && countdown <= 60;
  const isSubmitting = submitting || autoSubmitting;
  const startButtonLabel = quiz && attemptOrdinal > 1 ? 'Start next attempt' : 'Start attempt';

  const buildAttemptStorageKey = useCallback((quizId: string) => {
    if (!user?.id) {
      return null;
    }
    return `weekQuizAttempt:${user.id}:${quizId}`;
  }, [user?.id]);

  const persistAttemptProgress = useCallback(
    async (overrides?: Partial<StoredAttemptProgress>, force = false) => {
      if (!quiz) {
        return;
      }
      const key = buildAttemptStorageKey(quiz.quiz.id);
      if (!key) {
        return;
      }
      if (!force && !attemptStarted) {
        return;
      }
      const payload: StoredAttemptProgress = {
        quiz_id: quiz.quiz.id,
        attempt_number: attemptOrdinal,
        answers,
        started_at: attemptStartedAt,
        ...overrides,
      };
      try {
        await AsyncStorage.setItem(key, JSON.stringify(payload));
      } catch (err) {
        console.warn('[WeekQuizScreen] Failed to persist attempt progress', err);
      }
    },
    [answers, attemptOrdinal, attemptStarted, attemptStartedAt, buildAttemptStorageKey, quiz],
  );

  const clearAttemptProgress = useCallback(
    async (quizId: string) => {
      if (!quizId) {
        return;
      }
      const key = buildAttemptStorageKey(quizId);
      if (!key) {
        return;
      }
      try {
        await AsyncStorage.removeItem(key);
      } catch (err) {
        console.warn('[WeekQuizScreen] Failed to clear attempt progress', err);
      }
    },
    [buildAttemptStorageKey],
  );

  const restoreAttemptIfPossible = useCallback(
    async (response: WeekQuizLearnerResponse) => {
      const key = buildAttemptStorageKey(response.quiz.id);
      if (!key) {
        return false;
      }
      try {
        const storedRaw = await AsyncStorage.getItem(key);
        if (!storedRaw) {
          return false;
        }
        const stored: StoredAttemptProgress = JSON.parse(storedRaw);
        if (!stored || stored.attempt_number !== response.attempt_number) {
          await AsyncStorage.removeItem(key);
          return false;
        }
        if (response.status === 'passed' || response.remaining_attempts <= 0) {
          await AsyncStorage.removeItem(key);
          return false;
        }
        setAnswers(stored.answers ?? {});
        setAttemptStarted(true);
        const startedIso = stored.started_at ?? new Date().toISOString();
        setAttemptStartedAt(startedIso);
        if (response.quiz.time_limit_minutes) {
          const limitSeconds = response.quiz.time_limit_minutes * 60;
          let remaining = limitSeconds;
          if (stored.started_at) {
            const elapsed = Math.floor((Date.now() - new Date(stored.started_at).getTime()) / 1000);
            remaining = Math.max(limitSeconds - elapsed, 0);
          }
          setCountdown(remaining);
        } else {
          setCountdown(null);
        }
        if (Object.keys(stored.answers ?? {}).length > 0) {
          show('Resumed your in-progress attempt.', 'info');
        }
        return true;
      } catch (err) {
        console.warn('[WeekQuizScreen] Failed to restore attempt progress', err);
        await AsyncStorage.removeItem(key);
        return false;
      }
    },
    [buildAttemptStorageKey, show],
  );

  const fetchQuiz = useCallback(async () => {
    if (!token || !weekId) {
      setError('Missing context to load quiz.');
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const response = await getWeekQuizLearner(token, weekId);
      setQuiz(response);
      const restored = await restoreAttemptIfPossible(response);
      if (!restored) {
        setAnswers({});
        setAttemptStarted(false);
        setAttemptStartedAt(null);
        setCountdown(null);
        await clearAttemptProgress(response.quiz.id);
      }
    } catch (err) {
      console.error('[WeekQuizScreen] Failed to fetch quiz', err);
      setError((err as Error)?.message ?? 'Failed to load quiz');
    } finally {
      setLoading(false);
    }
  }, [clearAttemptProgress, restoreAttemptIfPossible, token, weekId]);

  useEffect(() => {
    void fetchQuiz();
  }, [fetchQuiz]);


  const handleSelect = useCallback((questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const handleMultiSelectToggle = useCallback((questionId: string, value: string) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[questionId]) ? (prev[questionId] as string[]) : [];
      const exists = current.includes(value);
      const next = exists ? current.filter((entry) => entry !== value) : [...current, value];
      return { ...prev, [questionId]: next };
    });
  }, []);

  const handleShortAnswerChange = useCallback((questionId: string, text: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: text }));
  }, []);

  useEffect(() => {
    if (!attemptStarted || !quiz) {
      return;
    }
    void persistAttemptProgress();
  }, [answers, attemptStarted, attemptStartedAt, persistAttemptProgress, quiz]);

  const handleStartAttempt = useCallback(() => {
    if (!quiz || !canSubmit) {
      return;
    }
    const startedIso = new Date().toISOString();
    setAnswers({});
    setAttemptStarted(true);
    setAttemptStartedAt(startedIso);
    if (quiz.quiz.time_limit_minutes) {
      setCountdown(quiz.quiz.time_limit_minutes * 60);
    } else {
      setCountdown(null);
    }
    void persistAttemptProgress({ answers: {}, started_at: startedIso }, true);
  }, [canSubmit, persistAttemptProgress, quiz]);

  const buildPayload = useCallback((): QuizAttemptSubmitRequest => {
    const responses = Object.entries(answers)
      .filter(([, value]) => value !== undefined && value !== null)
      .map(([question_id, value]) => ({ question_id, value }));
    return { responses };
  }, [answers]);

  const handleSubmit = useCallback(async ({ autoSubmit = false }: { autoSubmit?: boolean } = {}) => {
    if (!quiz || !token) {
      return;
    }
    if (!autoSubmit && !attemptStarted) {
      show('Start the quiz before submitting answers.', 'info');
      return;
    }
    if (!autoSubmit) {
      setSubmitting(true);
    }
    try {
      const payload = buildPayload();
      if (!autoSubmit) {
        if (unansweredQuestionIds.length > 0) {
          show('Please answer every question before submitting.', 'info');
          return;
        }
        if (!payload.responses.length) {
          show('Answer at least one question before submitting.', 'info');
          return;
        }
      }
      const summary = await submitWeekQuizAttempt(token, quiz.quiz.id, payload);
      const message = autoSubmit
        ? 'Time is up. We submitted this attempt automatically.'
        : summary.passed
          ? 'Great job! You passed the quiz.'
          : 'Attempt submitted. Keep going!';
      const toastType = autoSubmit ? 'info' : summary.passed ? 'success' : 'info';
      show(message, toastType);
      setAttemptStarted(false);
      setAttemptStartedAt(null);
      setCountdown(null);
      setAnswers({});
      await clearAttemptProgress(quiz.quiz.id);
      await fetchQuiz();
    } catch (err) {
      console.error('[WeekQuizScreen] Submit failed', err);
      show((err as Error)?.message ?? 'Failed to submit quiz attempt.', 'error');
    } finally {
      if (!autoSubmit) {
        setSubmitting(false);
      }
    }
  }, [attemptStarted, buildPayload, clearAttemptProgress, fetchQuiz, quiz, show, token, unansweredQuestionIds]);

  useEffect(() => {
    if (!attemptStarted || countdown === null || countdown <= 0) {
      return;
    }
    const timerId = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null) {
          return prev;
        }
        return prev > 0 ? prev - 1 : 0;
      });
    }, 1000);
    return () => clearInterval(timerId);
  }, [attemptStarted, countdown]);

  useEffect(() => {
    if (!attemptStarted || countdown === null || countdown > 0 || autoSubmitting) {
      return;
    }
    setAutoSubmitting(true);
    (async () => {
      try {
        await handleSubmit({ autoSubmit: true });
      } finally {
        setAutoSubmitting(false);
      }
    })();
  }, [attemptStarted, autoSubmitting, countdown, handleSubmit]);

  const renderQuestion = useCallback((question: Question, index: number) => {
    const answer = answers[question.id];
    const baseCardStyle = {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      padding: 12,
      gap: 8,
    } as const;

    switch (question.question_type) {
      case 'multiple_choice':
      case 'true_false': {
        const options = question.question_type === 'true_false'
          ? question.options?.length ? question.options : ['True', 'False']
          : question.options;
        return (
          <View key={question.id} style={baseCardStyle}>
            <Text style={{ color: colors.textMuted, fontSize: 12, textTransform: 'uppercase' }}>Question {index + 1}</Text>
            <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{question.prompt}</Text>
            <OptionGroup
              value={typeof answer === 'string' ? answer : undefined}
              onChange={(val) => handleSelect(question.id, val as string)}
              options={options}
            />
          </View>
        );
      }
      case 'multi_select': {
        return (
          <View key={question.id} style={baseCardStyle}>
            <Text style={{ color: colors.textMuted, fontSize: 12, textTransform: 'uppercase' }}>Question {index + 1}</Text>
            <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{question.prompt}</Text>
            <OptionGroup
              multi
              value={Array.isArray(answer) ? answer : []}
              onChange={(val) => handleMultiSelectToggle(question.id, val as string)}
              options={question.options}
            />
          </View>
        );
      }
      case 'short_answer':
      default:
        return (
          <View key={question.id} style={baseCardStyle}>
            <Text style={{ color: colors.textMuted, fontSize: 12, textTransform: 'uppercase' }}>Question {index + 1}</Text>
            <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{question.prompt}</Text>
            <TextInput
              placeholder="Type your answer"
              placeholderTextColor={colors.textMuted}
              style={{
                borderWidth: 1,
                borderColor: colors.borderSubtle,
                borderRadius: 8,
                padding: 10,
                color: colors.charcoal,
              }}
              multiline
              value={typeof answer === 'string' ? answer : ''}
              onChangeText={(text) => handleShortAnswerChange(question.id, text)}
            />
          </View>
        );
    }
  }, [answers, colors.borderSubtle, colors.charcoal, colors.textMuted, handleMultiSelectToggle, handleSelect, handleShortAnswerChange]);

  const attemptStatus = useMemo(() => {
    if (!quiz) return null;
    if (attemptStarted) {
      return 'In progress';
    }
    if (quiz.status === 'passed') {
      return 'Passed';
    }
    if (quiz.remaining_attempts <= 0) {
      return 'Attempts exhausted';
    }
    return quiz.status?.replace(/_/g, ' ') ?? 'Not started';
  }, [attemptStarted, quiz]);

  const scrollPaddingBottom = showQuestions ? 160 : 48;

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error || !quiz) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.bg }}>
        <Text style={{ color: colors.textMuted, marginBottom: 16 }}>{error ?? 'Quiz not available right now.'}</Text>
        <Button title="Go back" onPress={() => router.back()} variant="outline" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
  <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: scrollPaddingBottom }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 20, fontWeight: '700', color: colors.charcoal }}>{headerTitle}</Text>
          <Text style={{ color: colors.textMuted }}>{quiz.quiz.title}</Text>
        </View>

        <Card padded style={{ gap: 8 }}>
          <Text style={{ color: colors.charcoal, fontWeight: '600' }}>Overview</Text>
          <Text style={{ color: colors.textMuted }}>
            {quiz.questions.length} questions · Max {totalPoints} pts · Passing score {quiz.quiz.passing_score}
          </Text>
          <Text style={{ color: colors.textMuted }}>
            Attempts remaining: {quiz.remaining_attempts} / {quiz.max_attempts}
          </Text>
          {attemptLabel ? <Text style={{ color: colors.textMuted }}>{attemptLabel}</Text> : null}
          {quiz.quiz.time_limit_minutes ? (
            <Text style={{ color: colors.textMuted }}>Time limit: {quiz.quiz.time_limit_minutes} min</Text>
          ) : null}
          {quiz.last_score != null ? (
            <Text style={{ color: colors.textMuted }}>
              Last attempt: {quiz.last_score}
              {quiz.last_max_score ? ` / ${quiz.last_max_score}` : ''}
            </Text>
          ) : null}
          {attemptStatus ? (
            <View style={{ marginTop: 4 }}>
              <Text style={{ color: colors.textSubtle, textTransform: 'capitalize' }}>Status: {attemptStatus}</Text>
            </View>
          ) : null}
        </Card>

        {canSubmit && !attemptStarted ? (
          <Card padded style={{ gap: 12, borderColor: colors.borderSubtle, borderWidth: 1 }}>
            <View style={{ gap: 4 }}>
              <Text style={{ color: colors.charcoal, fontWeight: '600' }}>Ready to start?</Text>
              <Text style={{ color: colors.textMuted }}>
                {attemptLabel ? `${attemptLabel}.` : 'This is your next attempt.'} Once you tap start, the quiz will unlock and we will begin tracking your time.
              </Text>
              {quiz.quiz.time_limit_minutes ? (
                <Text style={{ color: colors.textMuted }}>
                  You’ll have {quiz.quiz.time_limit_minutes} minute{quiz.quiz.time_limit_minutes === 1 ? '' : 's'} to finish.
                </Text>
              ) : null}
            </View>
            <Button title={startButtonLabel} onPress={handleStartAttempt} disabled={!canSubmit} />
          </Card>
        ) : null}

        {attemptStarted && countdownLabel ? (
          <View
            style={{
              padding: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: timerCritical ? colors.statusError : colors.borderSubtle,
              backgroundColor: timerCritical ? `${colors.statusError}11` : colors.surfaceAlt,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Time remaining</Text>
            <Text style={{ color: timerCritical ? colors.statusError : colors.charcoal, fontSize: 18, fontWeight: '700' }}>{countdownLabel}</Text>
          </View>
        ) : null}

        {showQuestions ? (
          <View style={{ gap: 12 }}>
            {quiz.questions.map((question, index) => renderQuestion(question, index))}
            <Card padded style={{ gap: 8, borderColor: colors.borderSubtle, borderWidth: 1 }}>
              <Text style={{ color: colors.charcoal, fontWeight: '600' }}>Ready to submit?</Text>
              <Text style={{ color: colors.textMuted }}>
                Double-check your answers below. You can still edit them before submitting.
              </Text>
              {unansweredQuestionIds.length > 0 ? (
                <Text style={{ color: colors.statusError }}>
                  {unansweredQuestionIds.length} question{unansweredQuestionIds.length === 1 ? '' : 's'} still need an answer.
                </Text>
              ) : (
                <Text style={{ color: colors.textSubtle }}>All questions are answered. Submit when you’re ready.</Text>
              )}
              <Button
                title={autoSubmitting ? 'Submitting…' : 'Submit attempt'}
                onPress={() => handleSubmit()}
                disabled={!canSubmit || isSubmitting}
                loading={isSubmitting}
              />
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                Your answers save automatically. Leaving this screen will resume your attempt later.
              </Text>
            </Card>
          </View>
        ) : null}

        {!canSubmit ? (
          <Card padded style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle }}>
            <Text style={{ color: colors.textMuted }}>
              {quiz.status === 'passed'
                ? 'You have already passed this quiz. Review the material anytime.'
                : 'No attempts remaining. Please contact your instructor if you need another try.'}
            </Text>
          </Card>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function OptionGroup({ value, onChange, options, multi }: OptionGroupProps & { options?: string[]; multi?: boolean }) {
  const { colors } = useThemeTokens();
  if (!options?.length) {
    return <Text style={{ color: colors.textMuted }}>No options configured.</Text>;
  }
  return (
    <View style={{ gap: 8 }}>
      {options.map((option) => {
        const selected = multi
          ? Array.isArray(value) && value.includes(option)
          : value === option;
        return (
          <TouchableOpacity
            key={option}
            onPress={() => (multi ? onChange(option) : onChange(option))}
            style={{
              padding: 12,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: selected ? colors.primary : colors.borderSubtle,
              backgroundColor: selected ? colors.surfaceAlt : colors.surface,
            }}
          >
            <Text style={{ color: selected ? colors.primary : colors.charcoal, fontWeight: '600' }}>{option}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
