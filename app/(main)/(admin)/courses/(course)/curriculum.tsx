import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import OfferingSummaryCard from '@/app/(main)/hub/courses/components/OfferingSummaryCard';
import { WeekBrowser } from '@/app/(main)/hub/courses/components/WeekBrowser';
import WeekQuizManager from '@/components/admin/WeekQuizManager';
import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { getCourseOfferings, getOfferingSchedule, setWeekPublish } from '@/services/courses';
import {
  createBlock,
  createChapter,
  createSession,
  createWeek,
  listChapters,
} from '@/services/courses/curriculum-admin';
import { errorMessage } from '@/utils/error-message';
import { canManageCourses } from '@/utils/staff-access';

export default function AdminCourseCurriculum() {
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useThemeTokens();
  const { token, user } = useAuth();
  const canManage = canManageCourses(user?.role);
  const { courseId } = useAdminCourse();

  const [offerings, setOfferings] = useState<any[]>([]);
  const [offeringsLoading, setOfferingsLoading] = useState(false);
  const [offeringsLoaded, setOfferingsLoaded] = useState(false);
  const [offeringsError, setOfferingsError] = useState<string | null>(null);
  const [offeringId, setOfferingId] = useState<string | null>(null);

  const [weeks, setWeeks] = useState<Array<{ id: string; week_number: number; title?: string | null; is_published?: boolean }>>([]);
  const [chapters, setChapters] = useState<Array<{ id: string; title: string; sequence?: number }>>([]);
  const [weekSessions, setWeekSessions] = useState<Record<string, Array<{ id: string; title: string; sequence_in_week: number }>>>({});

  const [showChapterSheet, setShowChapterSheet] = useState(false);
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterDescription, setChapterDescription] = useState('');
  const [creatingChapter, setCreatingChapter] = useState(false);

  const [showSessionSheet, setShowSessionSheet] = useState(false);
  const [sessionSheetWeekId, setSessionSheetWeekId] = useState<string | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [sessionTitle, setSessionTitle] = useState('');

  const [showBlockSheet, setShowBlockSheet] = useState(false);
  const [blockSheetSessionId, setBlockSheetSessionId] = useState<string | null>(null);
  const [blockHeading, setBlockHeading] = useState('');

  const [selectedWeekId, setSelectedWeekId] = useState<string | null>(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [publishLoading, setPublishLoading] = useState<string | null>(null);
  const [creatingWeek, setCreatingWeek] = useState(false);

  const horizontalPad = spacing?.[4] ?? 16;

  const loadChapters = useCallback(async () => {
    if (!token || !courseId) return;
    try {
      const list = await listChapters(courseId, token);
      setChapters(list.map(c => ({ id: c.id, title: c.title, sequence: c.sequence })));
    } catch {
      // Keep derived chapters if chapter endpoint fails
    }
  }, [token, courseId]);

  const loadOfferings = useCallback(async () => {
    if (!token || !courseId) return;
    setOfferingsLoading(true);
    setOfferingsError(null);
    try {
      const list = await getCourseOfferings(courseId, token);
      setOfferings(list || []);
      setOfferingsLoaded(true);
      if (list?.length) {
        setOfferingId(prev => (prev && list.some((o: any) => o.id === prev) ? prev : list[0].id));
      } else {
        setOfferingId(null);
      }
    } catch (err) {
      setOfferingsError(errorMessage(err, 'Failed to load offerings.'));
    } finally {
      setOfferingsLoading(false);
    }
  }, [token, courseId]);

  const loadSchedule = useCallback(async (targetOfferingId: string) => {
    if (!token) return;
    setScheduleLoading(true);
    setScheduleError(null);
    try {
      const resp = await getOfferingSchedule(targetOfferingId, token);
      const wk = (resp.weeks || []).map(w => ({
        id: w.week.id,
        week_number: w.week.week_number,
        title: w.week.title || null,
        is_published: !!w.week.is_published,
      }));
      setWeeks(wk);
      setSelectedWeekId(prev => (prev && wk.some(w => w.id === prev) ? prev : wk[0]?.id ?? null));

      const uniqueChapters = new Map<string, string>();
      const ws: Record<string, Array<{ id: string; title: string; sequence_in_week: number }>> = {};
      (resp.weeks || []).forEach(entry => {
        const list: Array<{ id: string; title: string; sequence_in_week: number }> = [];
        (entry.sessions || []).forEach(s => {
          uniqueChapters.set(s.chapter.id, s.chapter.title);
          const title = s.session.session_title || s.chapter.title || `Session ${s.session.sequence_in_week}`;
          list.push({ id: s.session.id, title, sequence_in_week: s.session.sequence_in_week });
        });
        ws[entry.week.id] = list.sort((a, b) => a.sequence_in_week - b.sequence_in_week);
      });
      setChapters(prev => {
        const merged = new Map(prev.map(ch => [ch.id, ch]));
        uniqueChapters.forEach((title, id) => {
          if (!merged.has(id)) merged.set(id, { id, title });
        });
        return Array.from(merged.values());
      });
      setWeekSessions(ws);
    } catch (err) {
      setScheduleError(errorMessage(err, 'Failed to load curriculum schedule.'));
    } finally {
      setScheduleLoading(false);
    }
  }, [token]);

  // The tabs stay open side by side, so each one reloads when opened: another tab may have changed this.
  useFocusEffect(useCallback(() => {
    void loadChapters();
    void loadOfferings();
  }, [loadChapters, loadOfferings]));

  useFocusEffect(useCallback(() => {
    if (!offeringId) return;
    void loadSchedule(offeringId);
  }, [offeringId, loadSchedule]));

  if (!canManage) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: horizontalPad, backgroundColor: colors.bg }}>
        <EmptyState
          icon="lock-closed-outline"
          title="Restricted"
          description="Admin or course manager only."
        />
      </View>
    );
  }

  const inputStyle = {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    padding: 10,
    borderRadius: 8,
    color: colors.charcoal,
  };

  const selectedWeek = weeks.find(w => w.id === selectedWeekId);
  const selectedOffering = offerings.find(o => o.id === offeringId);

  const sheetContainerStyle = {
    width: '100%' as const,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    paddingBottom: 16 + insets.bottom,
    gap: 10,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: 12, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={offeringsLoading && offeringsLoaded}
            onRefresh={() => {
              void loadChapters();
              void loadOfferings();
              if (offeringId) void loadSchedule(offeringId);
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Typography variant="headingSm" style={{ color: colors.charcoal }}>
          Curriculum
        </Typography>
        <Typography variant="body" style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
          Offering
        </Typography>

        {offeringsLoading && !offeringsLoaded ? (
          <ListSkeleton count={2} />
        ) : offeringsError && !offeringsLoaded ? (
          <LoadError message={offeringsError} onRetry={() => void loadOfferings()} />
        ) : offerings.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title="No offerings yet"
            description="Create an offering in the Overview tab to manage curriculum."
          />
        ) : (
          <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {offerings.map(o => {
              const active = o.id === offeringId;
              return (
                <Pressable
                  key={o.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => setOfferingId(o.id)}
                  style={{
                    minHeight: 36,
                    justifyContent: 'center',
                    paddingVertical: 6,
                    paddingHorizontal: 14,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.borderSubtle,
                    backgroundColor: active ? colors.primary : colors.surface,
                  }}
                >
                  <Typography
                    variant="bodySm"
                    style={{
                      color: active ? colors.primaryContrast : colors.charcoal,
                      fontFamily: 'Inter_600SemiBold',
                    }}
                  >
                    {o.code || o.label || o.id.slice(0, 6)}
                  </Typography>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {selectedOffering ? <OfferingSummaryCard offering={selectedOffering} /> : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button title="+ Chapter" onPress={() => setShowChapterSheet(true)} variant="outline" />
          {offeringId ? (
            <>
              <Button
                title={creatingWeek ? 'Adding…' : '+ Week'}
                disabled={creatingWeek}
                onPress={async () => {
                  if (!token || !offeringId) return;
                  setCreatingWeek(true);
                  try {
                    const nextNumber = (weeks[weeks.length - 1]?.week_number ?? 0) + 1;
                    await createWeek(offeringId, { week_number: nextNumber }, token);
                    await loadSchedule(offeringId);
                  } catch (err) {
                    Alert.alert('Error', errorMessage(err, 'Failed to create week.'));
                  } finally {
                    setCreatingWeek(false);
                  }
                }}
                variant="outline"
              />
              <Button
                title="+ Session"
                onPress={() => {
                  setSessionSheetWeekId(selectedWeekId);
                  setSelectedChapterId(chapters[0]?.id ?? null);
                  setShowSessionSheet(true);
                }}
                variant="outline"
              />
            </>
          ) : null}
        </View>

        {weeks.length > 0 ? (
          <View style={{ gap: 10 }}>
            <Typography variant="body" style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
              Weeks
            </Typography>
            <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {weeks.map(w => {
                const active = w.id === selectedWeekId;
                const published = !!w.is_published;
                return (
                  <Pressable
                    key={w.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedWeekId(w.id)}
                    style={{
                      minHeight: 36,
                      paddingVertical: 6,
                      paddingHorizontal: 14,
                      borderRadius: 18,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.borderSubtle,
                      backgroundColor: active ? colors.primary : colors.surface,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Typography
                      variant="bodySm"
                      style={{
                        color: active ? colors.primaryContrast : colors.charcoal,
                        fontFamily: 'Inter_600SemiBold',
                      }}
                    >
                      Week {w.week_number}
                    </Typography>
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: published
                          ? active
                            ? colors.primaryContrast
                            : colors.statusSuccess
                          : colors.textMuted,
                      }}
                    />
                  </Pressable>
                );
              })}
            </ScrollView>

            {selectedWeek ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <StatusBadge
                  label={selectedWeek.is_published ? 'Published' : 'Unpublished'}
                  tone={selectedWeek.is_published ? 'success' : 'warning'}
                />
                <Button
                  title={
                    publishLoading === selectedWeek.id
                      ? 'Saving…'
                      : selectedWeek.is_published
                        ? 'Unpublish'
                        : 'Publish'
                  }
                  onPress={async () => {
                    if (!token) return;
                    const cur = !!selectedWeek.is_published;
                    setPublishLoading(selectedWeek.id);
                    try {
                      await setWeekPublish(token, selectedWeek.id, !cur);
                      setWeeks(prev =>
                        prev.map(w => (w.id === selectedWeek.id ? { ...w, is_published: !cur } : w)),
                      );
                    } catch (err) {
                      Alert.alert('Error', errorMessage(err, 'Failed to update publish status.'));
                    } finally {
                      setPublishLoading(null);
                    }
                  }}
                  variant="outline"
                />
                <Button
                  title="+ Block"
                  onPress={() => {
                    setBlockSheetSessionId(null);
                    setShowBlockSheet(true);
                  }}
                  variant="outline"
                />
              </View>
            ) : null}
          </View>
        ) : null}

        {scheduleLoading ? (
          <ListSkeleton count={2} />
        ) : scheduleError && offeringId ? (
          <LoadError message={scheduleError} onRetry={() => void loadSchedule(offeringId)} />
        ) : (
          <WeekBrowser
            modules={
              (weeks.length
                ? weeks.map(w => ({
                    week: {
                      id: w.id,
                      offering_id: offeringId!,
                      week_number: w.week_number,
                      title: w.title,
                      is_published: !!w.is_published,
                      released_at: null,
                      notes: null,
                      created_at: new Date(),
                    },
                    sessions: [],
                  }))
                : []) as any
            }
            emptyMessage="No weeks yet. Tap + Week above to add one."
            isolateActiveWeek
          />
        )}

        {selectedWeekId ? (
          <WeekQuizManager
            weekId={selectedWeekId}
            weekNumber={selectedWeek?.week_number}
          />
        ) : null}
      </ScrollView>

      {/* Add Session Modal */}
      <Modal
        visible={showSessionSheet}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowSessionSheet(false);
          setSessionTitle('');
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' }}
        >
          <View style={sheetContainerStyle}>
            <Typography variant="headingSm" style={{ color: colors.charcoal }}>
              Add Session
            </Typography>
            <Typography variant="bodySmMuted">Choose Chapter</Typography>
            <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
              {chapters.map(ch => {
                const active = selectedChapterId === ch.id;
                return (
                  <Pressable
                    key={ch.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedChapterId(ch.id)}
                    style={{
                      minHeight: 36,
                      justifyContent: 'center',
                      paddingVertical: 6,
                      paddingHorizontal: 12,
                      borderRadius: 18,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.borderSubtle,
                      backgroundColor: active ? colors.primary : colors.surfaceAlt,
                    }}
                  >
                    <Typography
                      variant="bodySm"
                      style={{ color: active ? colors.primaryContrast : colors.charcoal }}
                    >
                      {ch.title}
                    </Typography>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Typography variant="bodySmMuted">Session Title</Typography>
            <TextInput
              accessibilityLabel="Session title"
              placeholder="Optional title"
              value={sessionTitle}
              onChangeText={setSessionTitle}
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                title="Save"
                onPress={async () => {
                  if (!token || !sessionSheetWeekId) return;
                  const chapterId = selectedChapterId || chapters[0]?.id;
                  if (!chapterId) {
                    Alert.alert('Validation', 'Add or choose a chapter first.');
                    return;
                  }
                  const list = weekSessions[sessionSheetWeekId] || [];
                  const nextSeq = (list[list.length - 1]?.sequence_in_week || 0) + 1;
                  try {
                    await createSession(
                      sessionSheetWeekId,
                      {
                        chapter_id: chapterId,
                        sequence_in_week: nextSeq,
                        session_title: sessionTitle || undefined,
                      },
                      token,
                    );
                    if (offeringId) await loadSchedule(offeringId);
                    setShowSessionSheet(false);
                    setSessionTitle('');
                  } catch (err) {
                    Alert.alert('Error', errorMessage(err, 'Failed to create session.'));
                  }
                }}
              />
              <Button
                title="Cancel"
                onPress={() => {
                  setShowSessionSheet(false);
                  setSessionTitle('');
                }}
                variant="outline"
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add Chapter Modal */}
      <Modal
        visible={showChapterSheet}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowChapterSheet(false);
          setChapterTitle('');
          setChapterDescription('');
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' }}
        >
          <View style={sheetContainerStyle}>
            <Typography variant="headingSm" style={{ color: colors.charcoal }}>
              Add Chapter
            </Typography>
            <Typography variant="bodySmMuted">Title</Typography>
            <TextInput
              accessibilityLabel="Chapter title"
              placeholder="Chapter title"
              value={chapterTitle}
              onChangeText={setChapterTitle}
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
            <Typography variant="bodySmMuted">Description</Typography>
            <TextInput
              accessibilityLabel="Chapter description"
              placeholder="Optional description"
              value={chapterDescription}
              onChangeText={setChapterDescription}
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                title={creatingChapter ? 'Saving…' : 'Save Chapter'}
                disabled={creatingChapter}
                onPress={async () => {
                  if (!token || !courseId || creatingChapter) return;
                  const trimmedTitle = chapterTitle.trim();
                  if (!trimmedTitle) {
                    Alert.alert('Validation', 'Chapter title is required.');
                    return;
                  }
                  const nextSequence = Math.max(0, ...chapters.map(c => c.sequence ?? 0)) + 1;
                  setCreatingChapter(true);
                  try {
                    const created = await createChapter(
                      courseId,
                      {
                        sequence: nextSequence,
                        title: trimmedTitle,
                        description: chapterDescription.trim() || null,
                      },
                      token,
                    );
                    setChapters(prev => [...prev, { id: created.id, title: created.title, sequence: created.sequence }]);
                    setSelectedChapterId(created.id);
                    setChapterTitle('');
                    setChapterDescription('');
                    setShowChapterSheet(false);
                  } catch (err) {
                    Alert.alert('Error', errorMessage(err, 'Failed to create chapter.'));
                  } finally {
                    setCreatingChapter(false);
                  }
                }}
              />
              <Button
                title="Cancel"
                onPress={() => {
                  setShowChapterSheet(false);
                  setChapterTitle('');
                  setChapterDescription('');
                }}
                variant="outline"
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add Block Modal */}
      <Modal
        visible={showBlockSheet}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowBlockSheet(false);
          setBlockHeading('');
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' }}
        >
          <View style={sheetContainerStyle}>
            <Typography variant="headingSm" style={{ color: colors.charcoal }}>
              Add Block
            </Typography>
            <Typography variant="bodySmMuted">Choose Session</Typography>
            <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
              {(selectedWeekId ? weekSessions[selectedWeekId] || [] : []).map(s => {
                const active = blockSheetSessionId === s.id;
                return (
                  <Pressable
                    key={s.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => setBlockSheetSessionId(s.id)}
                    style={{
                      minHeight: 36,
                      justifyContent: 'center',
                      paddingVertical: 6,
                      paddingHorizontal: 12,
                      borderRadius: 18,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.borderSubtle,
                      backgroundColor: active ? colors.primary : colors.surfaceAlt,
                    }}
                  >
                    <Typography
                      variant="bodySm"
                      style={{ color: active ? colors.primaryContrast : colors.charcoal }}
                    >
                      {s.title}
                    </Typography>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Typography variant="bodySmMuted">Heading</Typography>
            <TextInput
              accessibilityLabel="Block heading"
              placeholder="Optional heading"
              value={blockHeading}
              onChangeText={setBlockHeading}
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                title="Save"
                onPress={async () => {
                  if (!token || !blockSheetSessionId) return;
                  try {
                    await createBlock(
                      blockSheetSessionId,
                      { block_type: 'summary', heading: blockHeading || undefined },
                      token,
                    );
                    setShowBlockSheet(false);
                    setBlockHeading('');
                  } catch (err) {
                    Alert.alert('Error', errorMessage(err, 'Failed to create block.'));
                  }
                }}
              />
              <Button
                title="Cancel"
                onPress={() => {
                  setShowBlockSheet(false);
                  setBlockHeading('');
                }}
                variant="outline"
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
