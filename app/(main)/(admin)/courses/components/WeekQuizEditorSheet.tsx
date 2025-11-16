import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Button from '@/components/primitives/Button';
import { useToast } from '@/components/primitives/Toast';
import { useThemeTokens } from '@/contexts/ThemeContext';
import {
  createQuizQuestion,
  createWeekQuiz,
  deleteQuizQuestion,
  deleteWeekQuiz,
  getWeekQuizAdmin,
  updateQuizQuestion,
  updateWeekQuiz,
} from '@/services/courses';
import type {
  CourseWeekQuizSummary,
  QuizQuestion,
  QuizQuestionAdminResponse,
  QuizQuestionCreateRequest,
  QuizQuestionUpdateRequest,
  WeekQuizCreateRequest,
  WeekQuizUpdateRequest,
} from '@/services/courses';

const QUESTION_TYPES: QuizQuestion['question_type'][] = [
  'multiple_choice',
  'multi_select',
  'true_false',
  'short_answer',
];

const TRUE_FALSE_OPTIONS = ['True', 'False'];

type QuestionDraft = {
  id: string | null;
  question_type: QuizQuestion['question_type'];
  prompt: string;
  options: string[];
  answer_value: string | string[] | null;
  selected_option_indexes: number[];
  points: string;
  sequence: string;
};

const DEFAULT_QUESTION_DRAFT: QuestionDraft = {
  id: null,
  question_type: 'multiple_choice',
  prompt: '',
  options: ['', ''],
  answer_value: null,
  selected_option_indexes: [],
  points: '1',
  sequence: '',
};

type WeekQuizEditorSheetProps = {
  visible: boolean;
  onClose: () => void;
  token: string | null;
  weekId: string | null;
  weekLabel?: string;
  weekPublished?: boolean;
  quizSummary?: CourseWeekQuizSummary | null;
  onQuizChanged?: () => Promise<void> | void;
};

export default function WeekQuizEditorSheet({
  visible,
  onClose,
  token,
  weekId,
  weekLabel,
  weekPublished,
  quizSummary,
  onQuizChanged,
}: WeekQuizEditorSheetProps) {
  const { colors } = useThemeTokens();
  const { show } = useToast();
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [quizDetail, setQuizDetail] = useState<QuizQuestionAdminResponse | null>(null);
  const [metadataForm, setMetadataForm] = useState({
    title: '',
    description: '',
    passing_score: '0',
    max_attempts: '1',
    time_limit_minutes: '',
    published: false,
  });
  const [savingMetadata, setSavingMetadata] = useState(false);
  const [deletingQuiz, setDeletingQuiz] = useState(false);
  const [questionFormOpen, setQuestionFormOpen] = useState(false);
  const [questionDraft, setQuestionDraft] = useState<QuestionDraft>(DEFAULT_QUESTION_DRAFT);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [deletingQuestionId, setDeletingQuestionId] = useState<string | null>(null);

  const hasExistingQuiz = Boolean(quizDetail?.quiz || quizSummary?.quiz);
  const disableActions = !token || !weekId;

  const resetState = useCallback(() => {
    setQuizDetail(null);
    setMetadataForm({
      title: '',
      description: '',
      passing_score: '0',
      max_attempts: '1',
      time_limit_minutes: '',
      published: false,
    });
    setQuestionDraft(DEFAULT_QUESTION_DRAFT);
    setQuestionFormOpen(false);
  }, []);

  const syncMetadataFromQuiz = useCallback((quiz: QuizQuestionAdminResponse['quiz']) => {
    setMetadataForm({
      title: quiz.title ?? '',
      description: quiz.description ?? '',
      passing_score: String(quiz.passing_score ?? 0),
      max_attempts: String(quiz.max_attempts ?? 1),
      time_limit_minutes: quiz.time_limit_minutes ? String(quiz.time_limit_minutes) : '',
      published: !!quiz.published,
    });
  }, []);

  const loadQuizDetail = useCallback(
    async (showSpinner = true) => {
      if (!visible || !token || !weekId) return;
      if (showSpinner) setLoadingDetail(true);
      try {
        const detail = await getWeekQuizAdmin(token, weekId);
        setQuizDetail(detail);
        syncMetadataFromQuiz(detail.quiz);
      } catch (error: any) {
        const code = error?.code || error?.message;
        if (code && `${code}`.includes('course_week_quiz_not_found')) {
          setQuizDetail(null);
        } else {
          console.error('[WeekQuizEditorSheet] Failed to load quiz detail', error);
          show(error?.message || 'Unable to load quiz detail', 'error');
        }
      } finally {
        if (showSpinner) setLoadingDetail(false);
      }
    },
    [visible, token, weekId, syncMetadataFromQuiz, show],
  );

  useEffect(() => {
    if (!visible) {
      resetState();
      return;
    }
    if (weekId && token) {
      loadQuizDetail(!quizSummary?.quiz);
    }
  }, [visible, weekId, token, loadQuizDetail, quizSummary, resetState]);

  const handleMetadataChange = (field: string, value: string | boolean) => {
    setMetadataForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleMetadataSave = async () => {
    if (!token || !weekId) return;
    const title = metadataForm.title.trim();
    if (!title) {
      show('Quiz title is required', 'error');
      return;
    }
    const basePayload = {
      title,
      description: metadataForm.description.trim() || undefined,
      passing_score: Math.max(0, Number(metadataForm.passing_score) || 0),
      max_attempts: Math.max(1, Number(metadataForm.max_attempts) || 1),
      time_limit_minutes: metadataForm.time_limit_minutes
        ? Math.max(1, Number(metadataForm.time_limit_minutes) || 1)
        : undefined,
    } satisfies Partial<WeekQuizCreateRequest>;

    setSavingMetadata(true);
    try {
      if (quizDetail?.quiz) {
        const payload: WeekQuizUpdateRequest = {
          ...basePayload,
          published: metadataForm.published,
        };
        const updated = await updateWeekQuiz(token, quizDetail.quiz.id, payload);
        setQuizDetail(updated);
        syncMetadataFromQuiz(updated.quiz);
        show('Quiz updated', 'success');
      } else {
        const payload: WeekQuizCreateRequest = {
          title: basePayload.title!,
          description: basePayload.description,
          passing_score: basePayload.passing_score ?? 0,
          max_attempts: basePayload.max_attempts ?? 1,
          time_limit_minutes: basePayload.time_limit_minutes,
        };
        const created = await createWeekQuiz(token, weekId, payload);
        setQuizDetail(created);
        syncMetadataFromQuiz(created.quiz);
        show('Quiz created', 'success');
      }
      await onQuizChanged?.();
    } catch (error: any) {
      console.error('[WeekQuizEditorSheet] Failed to save quiz metadata', error);
      show(error?.message || 'Unable to save quiz settings', 'error');
    } finally {
      setSavingMetadata(false);
    }
  };

  const handleDeleteQuiz = async () => {
    if (!token || !weekId || !quizDetail?.quiz) return;
    setDeletingQuiz(true);
    try {
      await deleteWeekQuiz(token, weekId);
      show('Quiz deleted', 'success');
      resetState();
      await onQuizChanged?.();
    } catch (error: any) {
      console.error('[WeekQuizEditorSheet] Failed to delete quiz', error);
      show(error?.message || 'Unable to delete quiz', 'error');
    } finally {
      setDeletingQuiz(false);
    }
  };

  const beginCreateQuestion = () => {
    setQuestionDraft(DEFAULT_QUESTION_DRAFT);
    setQuestionFormOpen(true);
  };

  const beginEditQuestion = (question: QuizQuestion) => {
    const baseOptions =
      question.question_type === 'short_answer'
        ? []
        : question.question_type === 'true_false'
          ? TRUE_FALSE_OPTIONS.slice()
          : (question.options && question.options.length ? question.options.slice() : ['', '']);
    const answerIndexes: number[] = [];
    if (question.question_type === 'multi_select') {
      const answers = Array.isArray(question.answer_key) ? question.answer_key : [];
      answers.forEach((ans) => {
        const idx = baseOptions.findIndex((opt) => opt === ans);
        if (idx >= 0) {
          answerIndexes.push(idx);
        }
      });
    } else if (question.question_type === 'multiple_choice' || question.question_type === 'true_false') {
      if (typeof question.answer_key === 'string') {
        const idx = baseOptions.findIndex((opt) => opt === question.answer_key);
        if (idx >= 0) {
          answerIndexes.push(idx);
        }
      }
    }
    setQuestionDraft({
      id: question.id,
      question_type: question.question_type,
      prompt: question.prompt,
      options:
        question.question_type === 'short_answer'
          ? []
          : question.question_type === 'true_false'
            ? TRUE_FALSE_OPTIONS.slice()
            : (question.options && question.options.length ? question.options.slice() : ['', '']),
      answer_value:
        question.question_type === 'multi_select'
          ? (Array.isArray(question.answer_key) ? question.answer_key : [])
          : (question.answer_key ?? null),
      selected_option_indexes: answerIndexes,
      points: String(question.points ?? 1),
      sequence: question.sequence ? String(question.sequence) : '',
    });
    setQuestionFormOpen(true);
  };

  const handleQuestionFieldChange = (field: keyof QuestionDraft, value: any) => {
    setQuestionDraft((prev) => ({ ...prev, [field]: value }));
  };

  const isSelectionType = (questionDraft.question_type === 'multiple_choice'
    || questionDraft.question_type === 'multi_select'
    || questionDraft.question_type === 'true_false');

  const normalizedOptions = useMemo(() => {
    if (questionDraft.question_type === 'true_false') {
      return TRUE_FALSE_OPTIONS.slice();
    }
    if (!isSelectionType) return [];
    return (questionDraft.options || []).map((opt) => opt.trim()).filter((opt) => opt.length);
  }, [questionDraft.question_type, questionDraft.options, isSelectionType]);

  const toggleAnswerSelection = (option: string, index: number) => {
    const selectionOptions = questionDraft.question_type === 'true_false'
      ? TRUE_FALSE_OPTIONS
      : questionDraft.options;
    if (questionDraft.question_type === 'multi_select') {
      const existing = questionDraft.selected_option_indexes || [];
      const exists = existing.includes(index);
      const nextIndexes = exists ? existing.filter((i) => i !== index) : [...existing, index];
      const nextValues = nextIndexes.map((idx) => selectionOptions[idx] ?? '').filter((opt) => opt !== undefined);
      setQuestionDraft((prev) => ({
        ...prev,
        selected_option_indexes: nextIndexes,
        answer_value: nextValues,
      }));
    } else {
      setQuestionDraft((prev) => ({
        ...prev,
        selected_option_indexes: [index],
        answer_value: selectionOptions[index] ?? option,
      }));
    }
  };

  const handleSaveQuestion = async () => {
    if (!token || !weekId) return;
    if (!quizDetail?.quiz) {
      show('Create the quiz before adding questions', 'error');
      return;
    }
    const prompt = questionDraft.prompt.trim();
    if (!prompt) {
      show('Question prompt is required', 'error');
      return;
    }
    let answer: any = questionDraft.answer_value;
    const selectionOptions = questionDraft.question_type === 'true_false'
      ? TRUE_FALSE_OPTIONS
      : questionDraft.options;
    if (questionDraft.question_type === 'short_answer') {
      if (!answer || String(answer).trim() === '') {
        show('Provide a sample correct answer', 'error');
        return;
      }
      answer = String(answer).trim();
    } else if (questionDraft.question_type === 'multi_select') {
      const selectedIndexes = questionDraft.selected_option_indexes || [];
      if (!selectedIndexes.length) {
        show('Select at least one correct option', 'error');
        return;
      }
      const selectedValues = selectedIndexes
        .map((idx) => (selectionOptions[idx] ?? '').trim())
        .filter((opt) => opt.length);
      if (!selectedValues.length) {
        show('Fill in the option text before marking it correct.', 'error');
        return;
      }
      answer = selectedValues;
    } else if (isSelectionType) {
      if (!normalizedOptions.length) {
        show('Add at least one option', 'error');
        return;
      }
      const selectedIndex = questionDraft.selected_option_indexes?.[0];
      if (selectedIndex === undefined || selectedIndex < 0) {
        show('Select the correct option', 'error');
        return;
      }
      const selectedValue = (selectionOptions[selectedIndex] ?? '').trim();
      if (!selectedValue) {
        show('Fill in the option text before marking it correct.', 'error');
        return;
      }
      answer = selectedValue;
    }

    const payload: QuizQuestionCreateRequest | QuizQuestionUpdateRequest = {
      question_type: questionDraft.question_type,
      prompt,
      options: isSelectionType ? normalizedOptions : [],
      answer_key: answer,
      points: Math.max(0, Number(questionDraft.points) || 0),
      sequence: questionDraft.sequence ? Math.max(1, Number(questionDraft.sequence) || 1) : undefined,
    };

    setSavingQuestion(true);
    try {
      if (questionDraft.id) {
        await updateQuizQuestion(token, questionDraft.id, payload);
        show('Question updated', 'success');
      } else {
        await createQuizQuestion(token, quizDetail.quiz.id, payload as QuizQuestionCreateRequest);
        show('Question added', 'success');
      }
      await loadQuizDetail(false);
      await onQuizChanged?.();
      setQuestionFormOpen(false);
      setQuestionDraft(DEFAULT_QUESTION_DRAFT);
    } catch (error: any) {
      console.error('[WeekQuizEditorSheet] Failed to save question', error);
      show(error?.message || 'Unable to save question', 'error');
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!token) return;
    setDeletingQuestionId(questionId);
    try {
      await deleteQuizQuestion(token, questionId);
      show('Question deleted', 'success');
      await loadQuizDetail(false);
      await onQuizChanged?.();
    } catch (error: any) {
      console.error('[WeekQuizEditorSheet] Failed to delete question', error);
      show(error?.message || 'Unable to delete question', 'error');
    } finally {
      setDeletingQuestionId(null);
    }
  };

  const renderQuestionOptionsEditor = () => {
    if (!isSelectionType) return null;
    const options = questionDraft.question_type === 'true_false'
      ? TRUE_FALSE_OPTIONS
      : questionDraft.options;
    return (
      <View style={{ gap: 8 }}>
        <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Options</Text>
        {options.map((option, index) => (
          <View
            key={`${option}-${index}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            {questionDraft.question_type === 'true_false' ? (
              <Text style={{ color: colors.textMuted, flex: 1 }}>{option}</Text>
            ) : (
              <TextInput
                placeholder={`Option ${index + 1}`}
                value={option}
                onChangeText={(value) => {
                  setQuestionDraft((prev) => {
                    const copy = [...prev.options];
                    copy[index] = value;
                    return { ...prev, options: copy };
                  });
                }}
                placeholderTextColor={colors.textMuted}
                style={{
                  flex: 1,
                  backgroundColor: colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: colors.borderSubtle,
                  borderRadius: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  color: colors.charcoal,
                }}
              />
            )}
            <Pressable
              onPress={() => toggleAnswerSelection(option, index)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.borderSubtle,
                backgroundColor: questionDraft.selected_option_indexes?.includes(index)
                  ? colors.primary
                  : colors.surface,
              }}
            >
              <Text
                style={{
                  color: questionDraft.selected_option_indexes?.includes(index)
                    ? colors.bg
                    : colors.textSubtle,
                  fontWeight: '600',
                }}
              >
                Correct
              </Text>
            </Pressable>
            {questionDraft.question_type !== 'true_false' ? (
              <Pressable
                onPress={() => {
                  setQuestionDraft((prev) => {
                    const copy = prev.options.filter((_, idx) => idx !== index);
                    const nextOptions = copy.length ? copy : [''];
                    if (prev.question_type === 'multi_select' || prev.question_type === 'multiple_choice') {
                      const rawIndexes = prev.selected_option_indexes || [];
                      const reduced = rawIndexes
                        .filter((idx) => idx !== index)
                        .map((idx) => (idx > index ? idx - 1 : idx));
                      const selectionSource = nextOptions;
                      const nextValue = prev.question_type === 'multi_select'
                        ? reduced.map((idx) => selectionSource[idx] ?? '').filter((val) => val !== undefined)
                        : (reduced.length ? selectionSource[reduced[0]] ?? null : null);
                      return {
                        ...prev,
                        options: nextOptions,
                        selected_option_indexes: reduced,
                        answer_value: nextValue,
                      };
                    }
                    return { ...prev, options: nextOptions };
                  });
                }}
                style={{ padding: 4 }}
              >
                <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
        ))}
        {questionDraft.question_type !== 'true_false' ? (
          <Button
            title="Add option"
            size="sm"
            variant="outline"
            onPress={() => setQuestionDraft((prev) => ({ ...prev, options: [...prev.options, ''] }))}
          />
        ) : null}
      </View>
    );
  };

  const renderQuestionForm = () => {
    if (!questionFormOpen) return null;
    return (
      <View style={{ marginTop: 16, gap: 12 }}>
        <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 16 }}>
          {questionDraft.id ? 'Edit question' : 'New question'}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {QUESTION_TYPES.map((type) => (
            <Pressable
              key={type}
              onPress={() => {
                if (type === 'true_false') {
                  setQuestionDraft((prev) => ({
                    ...prev,
                    question_type: type,
                    options: TRUE_FALSE_OPTIONS.slice(),
                    answer_value: null,
                    selected_option_indexes: [],
                  }));
                } else if (type === 'short_answer') {
                  setQuestionDraft((prev) => ({
                    ...prev,
                    question_type: type,
                    options: [],
                    answer_value: '',
                    selected_option_indexes: [],
                  }));
                } else {
                  setQuestionDraft((prev) => ({
                    ...prev,
                    question_type: type,
                    options: prev.options.length ? prev.options : ['', ''],
                    answer_value: null,
                    selected_option_indexes: [],
                  }));
                }
              }}
              style={{
                paddingVertical: 6,
                paddingHorizontal: 12,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: questionDraft.question_type === type ? colors.primary : colors.borderSubtle,
                backgroundColor: questionDraft.question_type === type ? colors.primary : colors.surface,
              }}
            >
              <Text
                style={{
                  color: questionDraft.question_type === type ? colors.bg : colors.textSubtle,
                  fontWeight: '700',
                  textTransform: 'capitalize',
                }}
              >
                {type.replace('_', ' ')}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={{ gap: 6 }}>
          <Text style={{ color: colors.textMuted }}>Prompt</Text>
          <TextInput
            placeholder="Enter question prompt"
            value={questionDraft.prompt}
            onChangeText={(value) => handleQuestionFieldChange('prompt', value)}
            placeholderTextColor={colors.textMuted}
            multiline
            style={{
              minHeight: 80,
              backgroundColor: colors.surfaceAlt,
              borderWidth: 1,
              borderColor: colors.borderSubtle,
              borderRadius: 8,
              padding: 10,
              color: colors.charcoal,
              textAlignVertical: 'top',
            }}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textMuted }}>Points</Text>
            <TextInput
              placeholder="1"
              keyboardType="number-pad"
              value={questionDraft.points}
              onChangeText={(value) => handleQuestionFieldChange('points', value.replace(/[^0-9]/g, ''))}
              placeholderTextColor={colors.textMuted}
              style={{
                backgroundColor: colors.surfaceAlt,
                borderWidth: 1,
                borderColor: colors.borderSubtle,
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 8,
                color: colors.charcoal,
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textMuted }}>Sequence</Text>
            <TextInput
              placeholder="Auto"
              keyboardType="number-pad"
              value={questionDraft.sequence}
              onChangeText={(value) => handleQuestionFieldChange('sequence', value.replace(/[^0-9]/g, ''))}
              placeholderTextColor={colors.textMuted}
              style={{
                backgroundColor: colors.surfaceAlt,
                borderWidth: 1,
                borderColor: colors.borderSubtle,
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 8,
                color: colors.charcoal,
              }}
            />
          </View>
        </View>
        {renderQuestionOptionsEditor()}
        {questionDraft.question_type === 'short_answer' ? (
          <View style={{ gap: 6 }}>
            <Text style={{ color: colors.textMuted }}>Correct answer sample</Text>
            <TextInput
              placeholder="Expected answer"
              value={typeof questionDraft.answer_value === 'string' ? questionDraft.answer_value : ''}
              onChangeText={(value) => handleQuestionFieldChange('answer_value', value)}
              placeholderTextColor={colors.textMuted}
              style={{
                backgroundColor: colors.surfaceAlt,
                borderWidth: 1,
                borderColor: colors.borderSubtle,
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 8,
                color: colors.charcoal,
              }}
            />
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button
            title={savingQuestion ? 'Saving…' : questionDraft.id ? 'Save question' : 'Add question'}
            onPress={handleSaveQuestion}
            disabled={savingQuestion}
            style={{ flex: 1 }}
          />
          <Button
            title="Cancel"
            variant="outline"
            onPress={() => {
              setQuestionFormOpen(false);
              setQuestionDraft(DEFAULT_QUESTION_DRAFT);
            }}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1 }} onPress={onClose}>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              paddingHorizontal: 20,
              paddingTop: 16,
              paddingBottom: 16 + 24,
              elevation: 16,
              minHeight: '70%',
            }}
            onPress={(event) => event.stopPropagation()}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 18 }}>Week quiz</Text>
                {weekLabel ? (
                  <Text style={{ color: colors.textMuted }}>{weekLabel}</Text>
                ) : null}
              </View>
              <Button title="Close" variant="ghost" onPress={onClose} />
            </View>
            {!weekId || !token ? (
              <Text style={{ color: colors.textMuted }}>Select a week to configure its quiz.</Text>
            ) : (
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingBottom: 24, gap: 16 }}
                keyboardShouldPersistTaps="handled"
              >
                {loadingDetail ? (
                  <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                    <ActivityIndicator color={colors.primary} />
                  </View>
                ) : (
                  <>
                    {!weekPublished ? (
                      <View
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          backgroundColor: colors.statusInfo || '#FFF9E6',
                        }}
                      >
                        <Text style={{ color: colors.statusInfo || '#B88000', fontWeight: '600' }}>
                          Week not published
                        </Text>
                        <Text style={{ color: colors.textMuted }}>
                          Learners will only see this quiz after the week is published and released.
                        </Text>
                      </View>
                    ) : null}

                    <View style={{ gap: 10 }}>
                      <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 16 }}>Quiz settings</Text>
                      <TextInput
                        placeholder="Quiz title"
                        value={metadataForm.title}
                        onChangeText={(value) => handleMetadataChange('title', value)}
                        placeholderTextColor={colors.textMuted}
                        style={{
                          backgroundColor: colors.surfaceAlt,
                          borderWidth: 1,
                          borderColor: colors.borderSubtle,
                          borderRadius: 8,
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          color: colors.charcoal,
                        }}
                      />
                      <TextInput
                        placeholder="Description"
                        value={metadataForm.description}
                        onChangeText={(value) => handleMetadataChange('description', value)}
                        placeholderTextColor={colors.textMuted}
                        multiline
                        style={{
                          minHeight: 80,
                          backgroundColor: colors.surfaceAlt,
                          borderWidth: 1,
                          borderColor: colors.borderSubtle,
                          borderRadius: 8,
                          padding: 12,
                          color: colors.charcoal,
                          textAlignVertical: 'top',
                        }}
                      />
                      <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: colors.textMuted }}>Passing score</Text>
                          <TextInput
                            placeholder="0"
                            value={metadataForm.passing_score}
                            onChangeText={(value) => handleMetadataChange('passing_score', value.replace(/[^0-9]/g, ''))}
                            keyboardType="number-pad"
                            placeholderTextColor={colors.textMuted}
                            style={{
                              backgroundColor: colors.surfaceAlt,
                              borderWidth: 1,
                              borderColor: colors.borderSubtle,
                              borderRadius: 8,
                              paddingHorizontal: 12,
                              paddingVertical: 8,
                              color: colors.charcoal,
                            }}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: colors.textMuted }}>Max attempts</Text>
                          <TextInput
                            placeholder="1"
                            value={metadataForm.max_attempts}
                            onChangeText={(value) => handleMetadataChange('max_attempts', value.replace(/[^0-9]/g, ''))}
                            keyboardType="number-pad"
                            placeholderTextColor={colors.textMuted}
                            style={{
                              backgroundColor: colors.surfaceAlt,
                              borderWidth: 1,
                              borderColor: colors.borderSubtle,
                              borderRadius: 8,
                              paddingHorizontal: 12,
                              paddingVertical: 8,
                              color: colors.charcoal,
                            }}
                          />
                        </View>
                      </View>
                      <View>
                        <Text style={{ color: colors.textMuted }}>Time limit (minutes)</Text>
                        <TextInput
                          placeholder="Optional"
                          value={metadataForm.time_limit_minutes}
                          onChangeText={(value) => handleMetadataChange('time_limit_minutes', value.replace(/[^0-9]/g, ''))}
                          keyboardType="number-pad"
                          placeholderTextColor={colors.textMuted}
                          style={{
                            backgroundColor: colors.surfaceAlt,
                            borderWidth: 1,
                            borderColor: colors.borderSubtle,
                            borderRadius: 8,
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            color: colors.charcoal,
                          }}
                        />
                      </View>
                      {quizDetail?.quiz ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <View>
                            <Text style={{ color: colors.charcoal, fontWeight: '600' }}>Published</Text>
                            <Text style={{ color: colors.textMuted }}>Learners can take the quiz when published.</Text>
                          </View>
                          <Switch
                            value={metadataForm.published}
                            onValueChange={(value) => handleMetadataChange('published', value)}
                          />
                        </View>
                      ) : null}
                      <Button
                        title={savingMetadata ? 'Saving…' : quizDetail?.quiz ? 'Save changes' : 'Create quiz'}
                        onPress={handleMetadataSave}
                        disabled={savingMetadata || disableActions}
                      />
                      {quizDetail?.quiz ? (
                        <Button
                          title={deletingQuiz ? 'Deleting…' : 'Delete quiz'}
                          onPress={handleDeleteQuiz}
                          disabled={deletingQuiz}
                          variant="danger"
                        />
                      ) : null}
                    </View>

                    {quizDetail?.quiz ? (
                      <View style={{ gap: 10 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 16 }}>Questions</Text>
                          <Button size="sm" title="Add question" onPress={beginCreateQuestion} />
                        </View>
                        {quizDetail.questions.length ? (
                          <View style={{ gap: 8 }}>
                            {quizDetail.questions.map((question) => (
                              <View
                                key={question.id}
                                style={{
                                  borderWidth: 1,
                                  borderColor: colors.borderSubtle,
                                  borderRadius: 10,
                                  padding: 12,
                                  gap: 6,
                                }}
                              >
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                                    {question.question_type.replace('_', ' ')} • {question.points} pt{question.points === 1 ? '' : 's'}
                                  </Text>
                                  <View style={{ flexDirection: 'row', gap: 12 }}>
                                    <Pressable onPress={() => beginEditQuestion(question)}>
                                      <Ionicons name="create-outline" size={18} color={colors.textSubtle} />
                                    </Pressable>
                                    <Pressable onPress={() => handleDeleteQuestion(question.id)}>
                                      {deletingQuestionId === question.id ? (
                                        <ActivityIndicator size="small" color={colors.danger || '#D11'} />
                                      ) : (
                                        <Ionicons name="trash-outline" size={18} color={colors.danger || '#D11'} />
                                      )}
                                    </Pressable>
                                  </View>
                                </View>
                                <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{question.prompt}</Text>
                              </View>
                            ))}
                          </View>
                        ) : (
                          <Text style={{ color: colors.textMuted }}>No questions yet.</Text>
                        )}
                        {renderQuestionForm()}
                      </View>
                    ) : null}
                  </>
                )}
              </ScrollView>
            )}
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}
