import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from 'react-native';

import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type {
  AdminQuizQuestion,
  AdminWeekQuiz,
  QuizAttempt,
  QuizQuestionType,
} from '@/schemas/quizzes';
import {
  createQuizQuestion,
  createWeekQuiz,
  deleteQuizQuestion,
  deleteWeekQuiz,
  getWeekQuizAdmin,
  listQuizAttemptsAdmin,
  updateQuizQuestion,
  updateWeekQuiz,
} from '@/services/quizzes';
import { errorMessage } from '@/utils/error-message';

const QUESTION_TYPES: { value: QuizQuestionType; label: string }[] = [
  { value: 'multiple_choice', label: 'Multiple Choice' },
  { value: 'multi_select', label: 'Multi Select' },
  { value: 'true_false', label: 'True / False' },
  { value: 'short_answer', label: 'Short Answer' },
];

/** One option per line, so an option may contain a comma ("Father, Son and Holy Spirit"). */
function parseOptions(raw: string): string[] {
  return raw
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean);
}

function formatAnswerKey(key: unknown): string {
  if (Array.isArray(key)) return key.join(', ');
  if (key == null) return '—';
  return String(key);
}

export default function WeekQuizManager({ weekId, weekNumber }: { weekId: string; weekNumber?: number }) {
  const { token } = useAuth();
  const { colors } = useThemeTokens();

  const [data, setData] = useState<AdminWeekQuiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Quiz form state (used for create & edit)
  const [editingQuiz, setEditingQuiz] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDesc, setQuizDesc] = useState('');
  const [passingScore, setPassingScore] = useState('0');
  const [maxAttempts, setMaxAttempts] = useState('1');
  const [timeLimit, setTimeLimit] = useState('');

  // Question form state
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [questionType, setQuestionType] = useState<QuizQuestionType>('multiple_choice');
  const [prompt, setPrompt] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [answerKeyText, setAnswerKeyText] = useState('');
  const [multiAnswerKeys, setMultiAnswerKeys] = useState<string[]>([]);
  const [pointsText, setPointsText] = useState('1');

  // Attempts panel
  const [showAttempts, setShowAttempts] = useState(false);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);

  const loadQuiz = useCallback(async () => {
    if (!token || !weekId) return;
    setLoading(true);
    setShowAttempts(false);
    setAttempts([]);
    setEditingQuiz(false);
    setShowQuestionForm(false);
    setEditingQuestionId(null);
    try {
      const result = await getWeekQuizAdmin(token, weekId);
      setData(result);
    } catch (err) {
      Alert.alert('Error', errorMessage(err, 'Failed to load week quiz.'));
    } finally {
      setLoading(false);
    }
  }, [token, weekId]);

  useEffect(() => {
    void loadQuiz();
  }, [loadQuiz]);

  const totalPoints = data?.questions.reduce((sum, q) => sum + q.points, 0) ?? 0;

  const inputStyle = {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    color: colors.charcoal,
  };

  const resetQuestionForm = () => {
    setShowQuestionForm(false);
    setEditingQuestionId(null);
    setQuestionType('multiple_choice');
    setPrompt('');
    setOptionsText('');
    setAnswerKeyText('');
    setMultiAnswerKeys([]);
    setPointsText('1');
  };

  const startEditQuiz = () => {
    if (!data) return;
    setQuizTitle(data.quiz.title);
    setQuizDesc(data.quiz.description ?? '');
    setPassingScore(String(data.quiz.passing_score));
    setMaxAttempts(String(data.quiz.max_attempts));
    setTimeLimit(data.quiz.time_limit_minutes != null ? String(data.quiz.time_limit_minutes) : '');
    setEditingQuiz(true);
  };

  const handleSaveQuiz = async () => {
    if (!token || busy) return;
    const title = quizTitle.trim();
    if (!title) {
      Alert.alert('Validation', 'Quiz title is required.');
      return;
    }
    const passing = Number(passingScore.trim() || '0');
    const maxAtt = Number(maxAttempts.trim() || '1');
    const limitVal = timeLimit.trim() ? Number(timeLimit.trim()) : null;
    if (!Number.isInteger(passing) || passing < 0) {
      Alert.alert('Validation', 'Passing score must be a non-negative integer.');
      return;
    }
    if (!Number.isInteger(maxAtt) || maxAtt < 1) {
      Alert.alert('Validation', 'Max attempts must be at least 1.');
      return;
    }
    if (limitVal !== null && (!Number.isInteger(limitVal) || limitVal < 1)) {
      Alert.alert('Validation', 'Time limit must be a positive integer.');
      return;
    }

    setBusy(true);
    try {
      if (data && editingQuiz) {
        const updated = await updateWeekQuiz(token, data.quiz.id, {
          title,
          description: quizDesc.trim() || null,
          passing_score: passing,
          max_attempts: maxAtt,
          time_limit_minutes: limitVal,
        });
        setData(updated);
        setEditingQuiz(false);
      } else {
        const created = await createWeekQuiz(token, weekId, {
          title,
          description: quizDesc.trim() || null,
          passing_score: passing,
          max_attempts: maxAtt,
          time_limit_minutes: limitVal,
        });
        setData(created);
        setQuizTitle('');
        setQuizDesc('');
        setPassingScore('0');
        setMaxAttempts('1');
        setTimeLimit('');
      }
    } catch (err) {
      Alert.alert('Error', errorMessage(err, 'Failed to save quiz.'));
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!token || !data || busy) return;
    if (!data.quiz.published && data.questions.length === 0) {
      Alert.alert('No questions yet', 'Add at least one question before publishing this quiz.');
      return;
    }
    setBusy(true);
    try {
      const updated = await updateWeekQuiz(token, data.quiz.id, {
        published: !data.quiz.published,
      });
      setData(updated);
    } catch (err) {
      Alert.alert('Error', errorMessage(err, 'Failed to update publish status.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteQuiz = () => {
    if (!token || !data || busy) return;
    Alert.alert('Delete Quiz', 'Delete this quiz and all its questions?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteWeekQuiz(token, weekId);
            setData(null);
            setAttempts([]);
            setShowAttempts(false);
            resetQuestionForm();
          } catch (err) {
            Alert.alert('Error', errorMessage(err, 'Failed to delete quiz.'));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const handleToggleAttempts = async () => {
    if (!token || !data) return;
    if (showAttempts) {
      setShowAttempts(false);
      return;
    }
    setShowAttempts(true);
    setLoadingAttempts(true);
    try {
      const list = await listQuizAttemptsAdmin(token, data.quiz.id);
      setAttempts(list);
    } catch (err) {
      Alert.alert('Error', errorMessage(err, 'Failed to load attempts.'));
    } finally {
      setLoadingAttempts(false);
    }
  };

  const startEditQuestion = (q: AdminQuizQuestion) => {
    setEditingQuestionId(q.id);
    setQuestionType(q.question_type);
    setPrompt(q.prompt);
    setOptionsText((q.options || []).join('\n'));
    setPointsText(String(q.points));
    if (q.question_type === 'multi_select') {
      setMultiAnswerKeys(Array.isArray(q.answer_key) ? q.answer_key.map(String) : []);
      setAnswerKeyText('');
    } else {
      setAnswerKeyText(q.answer_key != null ? String(q.answer_key) : '');
      setMultiAnswerKeys([]);
    }
    setShowQuestionForm(true);
  };

  const toggleMultiAnswer = (opt: string) => {
    setMultiAnswerKeys(prev => (prev.includes(opt) ? prev.filter(x => x !== opt) : [...prev, opt]));
  };

  const handleSaveQuestion = async () => {
    if (!token || !data || busy) return;
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      Alert.alert('Validation', 'Question prompt is required.');
      return;
    }
    const points = Number(pointsText.trim() || '1');
    if (!Number.isInteger(points) || points < 0) {
      Alert.alert('Validation', 'Points must be a non-negative integer.');
      return;
    }

    let options: string[] = [];
    let answerKey: string | string[] = '';

    if (questionType === 'true_false') {
      options = ['True', 'False'];
      const chosen = answerKeyText.trim();
      if (chosen !== 'True' && chosen !== 'False') {
        Alert.alert('Validation', 'Select True or False as the correct answer.');
        return;
      }
      answerKey = chosen;
    } else if (questionType === 'multiple_choice') {
      options = parseOptions(optionsText);
      if (options.length < 2) {
        Alert.alert('Validation', 'Write at least 2 options, one per line.');
        return;
      }
      const chosen = answerKeyText.trim();
      if (!options.includes(chosen)) {
        Alert.alert('Validation', 'Tap the correct option.');
        return;
      }
      answerKey = chosen;
    } else if (questionType === 'multi_select') {
      options = parseOptions(optionsText);
      if (options.length < 2) {
        Alert.alert('Validation', 'Write at least 2 options, one per line.');
        return;
      }
      const selected = multiAnswerKeys.filter(k => options.includes(k));
      if (selected.length < 1) {
        Alert.alert('Validation', 'Select at least 1 correct option.');
        return;
      }
      answerKey = selected;
    } else {
      options = [];
      const chosen = answerKeyText.trim();
      if (!chosen) {
        Alert.alert('Validation', 'Answer key is required for short answer questions.');
        return;
      }
      answerKey = chosen;
    }

    setBusy(true);
    try {
      if (editingQuestionId) {
        const updated = await updateQuizQuestion(token, editingQuestionId, {
          prompt: trimmedPrompt,
          options,
          answer_key: answerKey,
          points,
        });
        setData(prev =>
          prev
            ? {
                ...prev,
                questions: prev.questions.map(q => (q.id === updated.id ? updated : q)),
              }
            : prev
        );
      } else {
        const created = await createQuizQuestion(token, data.quiz.id, {
          question_type: questionType,
          prompt: trimmedPrompt,
          options,
          answer_key: answerKey,
          points,
        });
        setData(prev =>
          prev ? { ...prev, questions: [...prev.questions, created] } : prev
        );
      }
      resetQuestionForm();
    } catch (err) {
      Alert.alert('Error', errorMessage(err, 'Failed to save question.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteQuestion = (questionId: string) => {
    if (!token || !data || busy) return;
    setBusy(true);
    deleteQuizQuestion(token, questionId)
      .then(() => {
        setData(prev =>
          prev ? { ...prev, questions: prev.questions.filter(q => q.id !== questionId) } : prev
        );
      })
      .catch(err => {
        Alert.alert('Error', errorMessage(err, 'Failed to delete question.'));
      })
      .finally(() => setBusy(false));
  };

  const parsedOptions = parseOptions(optionsText);

  return (
    <Card padded style={{ gap: 10, borderWidth: 1, borderColor: colors.borderSubtle }}>
      <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 16 }}>
        {weekNumber != null ? `Week ${weekNumber} Quiz` : 'Week Quiz'}
      </Text>

      {loading ? (
        <ActivityIndicator />
      ) : !data || editingQuiz ? (
        <View style={{ gap: 8 }}>
          <TextInput
            accessibilityLabel="Quiz title"
            placeholder="Quiz title"
            value={quizTitle}
            onChangeText={setQuizTitle}
            placeholderTextColor={colors.textMuted}
            style={inputStyle}
          />
          <TextInput
            accessibilityLabel="Quiz description"
            placeholder="Description (optional)"
            value={quizDesc}
            onChangeText={setQuizDesc}
            placeholderTextColor={colors.textMuted}
            style={inputStyle}
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Points to pass</Text>
              <TextInput
                accessibilityLabel="Passing score"
                placeholder="Passing score"
                keyboardType="number-pad"
                value={passingScore}
                onChangeText={setPassingScore}
                placeholderTextColor={colors.textMuted}
                style={inputStyle}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Attempts</Text>
              <TextInput
                accessibilityLabel="Max attempts"
                placeholder="Max attempts"
                keyboardType="number-pad"
                value={maxAttempts}
                onChangeText={setMaxAttempts}
                placeholderTextColor={colors.textMuted}
                style={inputStyle}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Minutes (optional)</Text>
              <TextInput
                accessibilityLabel="Time limit minutes"
                placeholder="Limit (min)"
                keyboardType="number-pad"
                value={timeLimit}
                onChangeText={setTimeLimit}
                placeholderTextColor={colors.textMuted}
                style={inputStyle}
              />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button
              title={busy ? 'Saving…' : data ? 'Save Quiz' : 'Create Quiz'}
              disabled={busy}
              onPress={() => void handleSaveQuiz()}
            />
            {editingQuiz ? (
              <Button title="Cancel" variant="outline" disabled={busy} onPress={() => setEditingQuiz(false)} />
            ) : null}
          </View>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          <View style={{ gap: 4 }}>
            <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 15 }}>{data.quiz.title}</Text>
            {data.quiz.description ? (
              <Text style={{ color: colors.textMuted }}>{data.quiz.description}</Text>
            ) : null}
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {`${data.quiz.published ? 'Published' : 'Draft'} · Pass: ${data.quiz.passing_score} of ${totalPoints} points · Max attempts: ${data.quiz.max_attempts}${data.quiz.time_limit_minutes ? ` · ${data.quiz.time_limit_minutes} min` : ''}`}
            </Text>
            {data.questions.length > 0 && data.quiz.passing_score > totalPoints ? (
              <Text accessibilityRole="alert" style={{ color: colors.danger, fontSize: 13 }}>
                {`Nobody can pass this quiz: it needs ${data.quiz.passing_score} points, but the questions add up to ${totalPoints}.`}
              </Text>
            ) : null}
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button title="Edit Quiz" variant="outline" disabled={busy} onPress={startEditQuiz} />
            <Button
              title={data.quiz.published ? 'Unpublish Quiz' : 'Publish Quiz'}
              variant="outline"
              disabled={busy}
              onPress={() => void handleTogglePublish()}
            />
            <Button
              title={showAttempts ? 'Hide Attempts' : 'View Attempts'}
              variant="outline"
              disabled={busy}
              onPress={() => void handleToggleAttempts()}
            />
            <Button title="Delete Quiz" variant="outline" disabled={busy} onPress={handleDeleteQuiz} />
          </View>

          {showAttempts ? (
            <View style={{ gap: 6, padding: 10, borderRadius: 8, backgroundColor: colors.surfaceAlt }}>
              <Text style={{ color: colors.charcoal, fontWeight: '600' }}>Attempts</Text>
              {loadingAttempts ? (
                <ActivityIndicator size="small" />
              ) : attempts.length === 0 ? (
                <Text style={{ color: colors.textMuted }}>No attempts yet.</Text>
              ) : (
                attempts.map(att => (
                  <Text key={att.attempt_id} style={{ color: colors.charcoal, fontSize: 12 }}>
                    {`#${att.attempt_number} · ${att.student_id ?? 'student'} · ${att.score}/${att.max_score} (${att.passed ? 'passed' : 'failed'})`}
                  </Text>
                ))
              )}
            </View>
          ) : null}

          <View style={{ gap: 8 }}>
            <Text style={{ color: colors.charcoal, fontWeight: '600' }}>
              {`Questions (${data.questions.length})`}
            </Text>
            {data.questions.map((q, idx) => (
              <View
                key={q.id}
                style={{ padding: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.borderSubtle, gap: 4 }}
              >
                <Text style={{ color: colors.charcoal, fontWeight: '600' }}>
                  {`${q.sequence || idx + 1}. ${q.prompt}`}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {`${QUESTION_TYPES.find(t => t.value === q.question_type)?.label ?? q.question_type} · ${q.points} pt(s) · Answer: ${formatAnswerKey(q.answer_key)}`}
                </Text>
                {q.options?.length ? (
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>{`Options: ${q.options.join(' / ')}`}</Text>
                ) : null}
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
                  <Pressable accessibilityRole="button" onPress={() => startEditQuestion(q)}>
                    <Text style={{ color: colors.primary, fontWeight: '600' }}>Edit Question</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => handleDeleteQuestion(q.id)}>
                    <Text style={{ color: colors.danger || colors.textMuted, fontWeight: '600' }}>Delete Question</Text>
                  </Pressable>
                </View>
              </View>
            ))}

            {!showQuestionForm ? (
              <Button
                title="+ Add Question"
                variant="outline"
                disabled={busy}
                onPress={() => {
                  resetQuestionForm();
                  setShowQuestionForm(true);
                }}
              />
            ) : (
              <View style={{ gap: 8, padding: 10, borderRadius: 8, backgroundColor: colors.surfaceAlt }}>
                <Text style={{ color: colors.charcoal, fontWeight: '600' }}>
                  {editingQuestionId ? 'Edit Question' : 'Add Question'}
                </Text>
                {!editingQuestionId ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {QUESTION_TYPES.map(t => {
                      const active = questionType === t.value;
                      return (
                        <Pressable
                          key={t.value}
                          onPress={() => {
                            setQuestionType(t.value);
                            setAnswerKeyText('');
                            setMultiAnswerKeys([]);
                          }}
                          style={{
                            paddingVertical: 6,
                            paddingHorizontal: 10,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: active ? colors.primary : colors.borderSubtle,
                            backgroundColor: active ? colors.primary : colors.surface,
                          }}
                        >
                          <Text style={{ color: active ? colors.bg : colors.charcoal, fontSize: 12 }}>
                            {t.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}

                <TextInput
                  accessibilityLabel="Question prompt"
                  placeholder="Question prompt"
                  value={prompt}
                  onChangeText={setPrompt}
                  placeholderTextColor={colors.textMuted}
                  style={inputStyle}
                />

                {questionType === 'multiple_choice' || questionType === 'multi_select' ? (
                  <TextInput
                    accessibilityLabel="Question options"
                    placeholder="Options, one per line"
                    value={optionsText}
                    onChangeText={setOptionsText}
                    multiline
                    placeholderTextColor={colors.textMuted}
                    style={inputStyle}
                  />
                ) : null}

                {questionType === 'true_false' ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {(['True', 'False'] as const).map(opt => {
                      const active = answerKeyText === opt;
                      return (
                        <Pressable
                          key={opt}
                          accessibilityRole="button"
                          onPress={() => setAnswerKeyText(opt)}
                          style={{
                            paddingVertical: 6,
                            paddingHorizontal: 14,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: active ? colors.primary : colors.borderSubtle,
                            backgroundColor: active ? colors.primary : colors.surface,
                          }}
                        >
                          <Text style={{ color: active ? colors.bg : colors.charcoal }}>{opt}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : questionType !== 'short_answer' ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {parsedOptions.length ? (
                      <Text style={{ color: colors.textMuted, fontSize: 12, width: '100%' }}>
                        {questionType === 'multi_select' ? 'Tap every correct option' : 'Tap the correct option'}
                      </Text>
                    ) : null}
                    {parsedOptions.map((opt, index) => {
                      const multiple = questionType === 'multi_select';
                      const active = multiple ? multiAnswerKeys.includes(opt) : answerKeyText === opt;
                      return (
                        <Pressable
                          key={`${index}-${opt}`}
                          accessibilityRole={multiple ? 'checkbox' : 'radio'}
                          accessibilityLabel={`Correct answer: ${opt}`}
                          accessibilityState={{ checked: active }}
                          onPress={() => (multiple ? toggleMultiAnswer(opt) : setAnswerKeyText(opt))}
                          style={{
                            paddingVertical: 6,
                            paddingHorizontal: 10,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: active ? colors.primary : colors.borderSubtle,
                            backgroundColor: active ? colors.primary : colors.surface,
                          }}
                        >
                          <Text style={{ color: active ? colors.bg : colors.charcoal, fontSize: 12 }}>{opt}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <TextInput
                    accessibilityLabel="Answer key"
                    placeholder="Correct answer"
                    value={answerKeyText}
                    onChangeText={setAnswerKeyText}
                    placeholderTextColor={colors.textMuted}
                    style={inputStyle}
                  />
                )}

                <Text style={{ color: colors.textMuted, fontSize: 12 }}>Points</Text>
                <TextInput
                  accessibilityLabel="Question points"
                  placeholder="Points"
                  keyboardType="number-pad"
                  value={pointsText}
                  onChangeText={setPointsText}
                  placeholderTextColor={colors.textMuted}
                  style={inputStyle}
                />

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button
                    title={busy ? 'Saving…' : 'Save Question'}
                    disabled={busy}
                    onPress={() => void handleSaveQuestion()}
                  />
                  <Button title="Cancel" variant="outline" disabled={busy} onPress={resetQuestionForm} />
                </View>
              </View>
            )}
          </View>
        </View>
      )}
    </Card>
  );
}
