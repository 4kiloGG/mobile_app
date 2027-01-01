import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import type { QuizAnswer } from '@/schemas/quizzes';
import { queryKeys } from '@/services/cache/queryClient';
import { getWeekQuiz, listMyQuizAttempts, submitQuizAttempt } from '@/services/quizzes';

function isAnswered(answer: QuizAnswer | undefined): boolean {
  return typeof answer === 'string' ? answer.trim() !== '' : Boolean(answer?.length);
}

/** A week's quiz with the student's answers and attempts. Answers stay until a submit succeeds. */
export function useWeekQuiz(weekId: string) {
  const { token } = useAuth();
  const client = useQueryClient();
  const [answers, setAnswers] = useState<Record<string, QuizAnswer>>({});
  const sending = useRef(false);

  const quiz = useQuery({
    queryKey: queryKeys.courses.weekQuiz(weekId),
    queryFn: () => getWeekQuiz(token!, weekId),
    enabled: Boolean(token && weekId),
  });
  const quizId = quiz.data?.quiz.id ?? '';
  const attempts = useQuery({
    queryKey: queryKeys.courses.quizAttempts(quizId),
    queryFn: () => listMyQuizAttempts(token!, quizId),
    enabled: Boolean(token && quizId),
  });

  const { mutateAsync, isPending } = useMutation({
    mutationFn: () => submitQuizAttempt(token!, quizId, answers),
    onSuccess: () => setAnswers({}),
    // Also after a failure: the attempt may have been saved before the connection dropped.
    onSettled: () => {
      void client.invalidateQueries({ queryKey: queryKeys.courses.weekQuiz(weekId) });
      void client.invalidateQueries({ queryKey: queryKeys.courses.quizAttempts(quizId) });
    },
  });

  const questions = quiz.data?.questions ?? [];
  const complete = questions.length > 0 && questions.every(question => isAnswered(answers[question.id]));
  const canAttempt = Boolean(quiz.data && quiz.data.remaining_attempts > 0)
    && quiz.data?.status !== 'passed'
    && !attempts.data?.some(attempt => attempt.passed);

  /** Send the answers. Returns null if there is nothing to send or a submit is already running. */
  const submit = async () => {
    // `isPending` only changes on the next render, after a second tap could get in.
    if (sending.current || !token || !complete || !canAttempt) return null;
    sending.current = true;
    try {
      return await mutateAsync();
    } finally {
      sending.current = false;
    }
  };

  return {
    quiz,
    attempts,
    answers,
    setAnswer: (questionId: string, answer: QuizAnswer) =>
      setAnswers(previous => ({ ...previous, [questionId]: answer })),
    complete,
    canAttempt,
    submit,
    submitting: isPending,
  };
}
