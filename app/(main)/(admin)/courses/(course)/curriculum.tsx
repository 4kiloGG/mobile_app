import React, { useEffect, useMemo, useState } from 'react';
import { Alert, View, Text, ScrollView, Pressable, ActivityIndicator, TextInput } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { getCourseOfferings, getOfferingSchedule, setWeekPublish } from '@/services/courses';
import { WeekBrowser } from '@/app/(main)/hub/courses/components/WeekBrowser';
import OfferingSummaryCard from '@/app/(main)/hub/courses/components/OfferingSummaryCard';
import Button from '@/components/primitives/Button';
import WeekQuizManager from '@/components/admin/WeekQuizManager';
import {
  listChapters,
  createChapter,
  createWeek,
  createSession,
  createBlock,
} from '@/services/courses/curriculum-admin';
import { errorMessage } from '@/utils/error-message';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AdminCourseCurriculum() {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeTokens();
  const { token, isAdmin, user } = useAuth();
  const canManage = isAdmin || user?.role === 'course_manager';
  const { courseId } = useAdminCourse();
  const [offerings, setOfferings] = useState<any[]>([]);
  const [offeringsLoading, setOfferingsLoading] = useState(false);
  const [offeringId, setOfferingId] = useState<string | null>(null);
  const [weeks, setWeeks] = useState<Array<{ id: string; week_number: number; title?: string | null; is_published?: boolean }>>([]);
  const [chapters, setChapters] = useState<Array<{ id: string; title: string; sequence?: number }>>([]);
  const [showChapterSheet, setShowChapterSheet] = useState(false);
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterDescription, setChapterDescription] = useState('');
  const [creatingChapter, setCreatingChapter] = useState(false);
  const [weekSessions, setWeekSessions] = useState<Record<string, Array<{ id: string; title: string; sequence_in_week: number }>>>({});
  const [showSessionSheet, setShowSessionSheet] = useState(false);
  const [showBlockSheet, setShowBlockSheet] = useState(false);
  const [sessionSheetWeekId, setSessionSheetWeekId] = useState<string | null>(null);
  const [blockSheetSessionId, setBlockSheetSessionId] = useState<string | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [sessionTitle, setSessionTitle] = useState('');
  const [blockHeading, setBlockHeading] = useState('');
  const [selectedWeekId, setSelectedWeekId] = useState<string | null>(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [publishLoading, setPublishLoading] = useState<string | null>(null);
  const [creatingWeek, setCreatingWeek] = useState(false);

  useEffect(() => {
    if (!token || !courseId) return;
    (async () => {
      try {
        const list = await listChapters(courseId, token);
        setChapters(list.map(c => ({ id: c.id, title: c.title, sequence: c.sequence })));
      } catch {
        // Keep derived chapters if chapter endpoint fails
      }
    })();
  }, [token, courseId]);

  useEffect(() => {
    if (!token || !courseId) return;
    (async () => {
      setOfferingsLoading(true);
      try {
        const list = await getCourseOfferings(courseId, token);
        setOfferings(list || []);
        if (list?.length) setOfferingId(list[0].id);
      } finally {
        setOfferingsLoading(false);
      }
    })();
  }, [token, courseId]);

  useEffect(() => {
    if (!token || !offeringId) return;
    (async () => {
      setScheduleLoading(true);
      try {
        const resp = await getOfferingSchedule(offeringId, token);
        const wk = (resp.weeks || []).map(w => ({ id: w.week.id, week_number: w.week.week_number, title: w.week.title || null, is_published: !!w.week.is_published }));
        setWeeks(wk);
        setSelectedWeekId(wk[0]?.id ?? null);
        // derive chapters and sessions map
        const uniqueChapters = new Map<string, string>();
        const ws: Record<string, Array<{ id: string; title: string; sequence_in_week: number }>> = {};
        (resp.weeks || []).forEach((entry) => {
          const list: Array<{ id: string; title: string; sequence_in_week: number }> = [];
          (entry.sessions || []).forEach((s) => {
            uniqueChapters.set(s.chapter.id, s.chapter.title);
            const title = s.session.session_title || s.chapter.title || `Session ${s.session.sequence_in_week}`;
            list.push({ id: s.session.id, title, sequence_in_week: s.session.sequence_in_week });
          });
          ws[entry.week.id] = list.sort((a,b)=>a.sequence_in_week-b.sequence_in_week);
        });
        setChapters(prev => {
          const merged = new Map(prev.map(ch => [ch.id, ch]));
          uniqueChapters.forEach((title, id) => {
            if (!merged.has(id)) merged.set(id, { id, title });
          });
          return Array.from(merged.values());
        });
        setWeekSessions(ws);
      } finally {
        setScheduleLoading(false);
      }
    })();
  }, [token, offeringId]);

  if (!canManage) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><Text style={{ color: colors.textMuted }}>Admin or course manager only</Text></View>;

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize: 18 }}>Curriculum</Text>
      <Text style={{ color: colors.charcoal, fontWeight:'600' }}>Offering</Text>
      {offeringsLoading ? (
        <ActivityIndicator />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {offerings.map(o => (
            <Pressable key={o.id} onPress={() => setOfferingId(o.id)} style={{ paddingVertical:6, paddingHorizontal:12, borderRadius:16, borderWidth:1, borderColor: o.id===offeringId? colors.primary: colors.borderSubtle, backgroundColor: o.id===offeringId? colors.primary: colors.surface }}>
              <Text style={{ color: o.id===offeringId? colors.bg: colors.textSubtle, fontWeight:'700' }}>{o.code || o.id.slice(0,6)}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
      {offeringId ? <OfferingSummaryCard offering={{ id: offeringId } as any} /> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button title="+ Chapter" onPress={() => setShowChapterSheet(true)} variant="outline" />
      </View>

      {offeringId ? (
        <View style={{ flexDirection:'row', flexWrap:'wrap', gap:8 }}>
          <Button title={creatingWeek ? 'Adding…' : '+ Week'} onPress={async () => {
            if (!token || !offeringId) return;
            setCreatingWeek(true);
            try {
              const nextNumber = (weeks[weeks.length - 1]?.week_number ?? 0) + 1;
              await createWeek(offeringId, { week_number: nextNumber }, token);
              const resp = await getOfferingSchedule(offeringId, token);
              const wk = (resp.weeks || []).map(w => ({ id: w.week.id, week_number: w.week.week_number, title: w.week.title || null, is_published: !!w.week.is_published }));
              setWeeks(wk);
              setSelectedWeekId(wk[wk.length - 1]?.id ?? null);
            } finally { setCreatingWeek(false); }
          }} variant='outline' />
          <Button title={'+ Session'} onPress={() => { setSessionSheetWeekId(selectedWeekId); setSelectedChapterId(chapters[0]?.id ?? null); setShowSessionSheet(true); }} variant='outline' />
        </View>
      ) : null}

      {weeks.length ? (
        <View style={{ gap: 8 }}>
          <Text style={{ color: colors.charcoal, fontWeight:'600' }}>Weeks</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {weeks.map((w) => {
              const active = w.id === selectedWeekId;
              const published = !!w.is_published;
              return (
                <Pressable key={w.id} onPress={() => setSelectedWeekId(w.id)} style={{ paddingVertical:6, paddingHorizontal:12, borderRadius:16, borderWidth:1, borderColor: active ? colors.primary : colors.borderSubtle, backgroundColor: active ? colors.primary : colors.surface, flexDirection:'row', alignItems:'center', gap:6 }}>
                  <Text style={{ color: active ? colors.bg : colors.textSubtle, fontWeight:'700' }}>Week {w.week_number}</Text>
                  <View style={{ width:8, height:8, borderRadius:4, backgroundColor: published ? colors.primary : colors.textMuted }} />
                </Pressable>
              );
            })}
          </ScrollView>
          {selectedWeekId ? (
            <View style={{ flexDirection:'row', alignItems:'center', gap:12 }}>
              <Text style={{ color: colors.textMuted }}>
                {(() => { const wk = weeks.find(x=>x.id===selectedWeekId); return wk?.is_published ? 'Published' : 'Unpublished'; })()}
              </Text>
              <Button
                title={(publishLoading===selectedWeekId) ? 'Saving…' : ((weeks.find(w=>w.id===selectedWeekId)?.is_published ? 'Unpublish' : 'Publish'))}
                onPress={async () => {
                  if (!token || !selectedWeekId) return;
                  const cur = weeks.find(w=>w.id===selectedWeekId)?.is_published ?? false;
                  setPublishLoading(selectedWeekId);
                  try {
                    await setWeekPublish(token, selectedWeekId, !cur);
                    setWeeks(prev => prev.map(w => w.id===selectedWeekId ? { ...w, is_published: !cur } : w));
                  } finally {
                    setPublishLoading(null);
                  }
                }}
                variant='outline'
              />
            </View>
          ) : null}
          <Button title={'+ Block'} onPress={() => { setBlockSheetSessionId(null); setShowBlockSheet(true); }} variant='outline' />
        </View>
      ) : null}

      {scheduleLoading ? (
        <ActivityIndicator />
      ) : (
        <WeekBrowser modules={(weeks.length? weeks.map(w => ({ week: { id: w.id, offering_id: offeringId!, week_number: w.week_number, title: w.title, is_published: !!w.is_published, released_at: null, notes: null, created_at: new Date() }, sessions: [] })) : []) as any} emptyMessage="No weeks yet. Use web admin to create weeks/sessions." isolateActiveWeek />
      )}

      {selectedWeekId ? (
        <WeekQuizManager
          weekId={selectedWeekId}
          weekNumber={weeks.find(w => w.id === selectedWeekId)?.week_number}
        />
      ) : null}

      {/* Inline sheet overlays for session/block creation */}
      {showSessionSheet && (
        <View style={{ position:'absolute', left:0, right:0, bottom:0, backgroundColor: colors.surface, borderTopLeftRadius:16, borderTopRightRadius:16, padding:16, paddingBottom:16+insets.bottom, shadowColor:'#000', shadowOpacity:0.1, shadowRadius:8 }}>
          <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:16 }}>Add Session</Text>
          <Text style={{ color: colors.textMuted, marginTop:8 }}>Choose Chapter</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap:8, paddingVertical:8 }}>
            {chapters.map(ch => (
              <Pressable key={ch.id} onPress={() => setSelectedChapterId(ch.id)} style={{ paddingVertical:6, paddingHorizontal:12, borderRadius:16, borderWidth:1, borderColor: selectedChapterId===ch.id ? colors.primary : colors.borderSubtle, backgroundColor: selectedChapterId===ch.id ? colors.primary : colors.surface }}>
                <Text style={{ color: selectedChapterId===ch.id ? colors.bg : colors.textSubtle, fontWeight:'700' }}>{ch.title}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={{ color: colors.textMuted }}>Session Title</Text>
          <TextInput placeholder="Optional title" value={sessionTitle} onChangeText={setSessionTitle} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal, marginTop:6, marginBottom:12 }} />
          <View style={{ flexDirection:'row', gap:8 }}>
            <Button title="Save" onPress={async () => {
              if (!token || !sessionSheetWeekId) return;
              const chapterId = selectedChapterId || chapters[0]?.id;
              if (!chapterId) return;
              const nextSeq = (weekSessions[sessionSheetWeekId]?.[weekSessions[sessionSheetWeekId].length-1]?.sequence_in_week || 0) + 1;
              await createSession(sessionSheetWeekId, { chapter_id: chapterId, sequence_in_week: nextSeq, session_title: sessionTitle || undefined }, token);
              // reload schedule to refresh local state
              if (offeringId) {
                const resp = await getOfferingSchedule(offeringId, token);
                const wk = (resp.weeks || []).map(w => ({ id: w.week.id, week_number: w.week.week_number, title: w.week.title || null, is_published: !!w.week.is_published }));
                setWeeks(wk);
                const uniqueChapters = new Map<string, string>();
                const ws: Record<string, Array<{ id: string; title: string; sequence_in_week: number }>> = {};
                (resp.weeks || []).forEach((entry) => {
                  const list: Array<{ id: string; title: string; sequence_in_week: number }> = [];
                  (entry.sessions || []).forEach((s) => {
                    uniqueChapters.set(s.chapter.id, s.chapter.title);
                    const title = s.session.session_title || s.chapter.title || `Session ${s.session.sequence_in_week}`;
                    list.push({ id: s.session.id, title, sequence_in_week: s.session.sequence_in_week });
                  });
                  ws[entry.week.id] = list.sort((a,b)=>a.sequence_in_week-b.sequence_in_week);
                });
                setChapters(prev => {
          const merged = new Map(prev.map(ch => [ch.id, ch]));
          uniqueChapters.forEach((title, id) => {
            if (!merged.has(id)) merged.set(id, { id, title });
          });
          return Array.from(merged.values());
        });
                setWeekSessions(ws);
              }
              setShowSessionSheet(false);
              setSessionTitle('');
            }} />
            <Button title="Cancel" onPress={() => { setShowSessionSheet(false); setSessionTitle(''); }} variant='outline' />
          </View>
        </View>
      )}
      {showChapterSheet && (
        <View style={{ position:'absolute', left:0, right:0, bottom:0, backgroundColor: colors.surface, borderTopLeftRadius:16, borderTopRightRadius:16, padding:16, paddingBottom:16+insets.bottom, shadowColor:'#000', shadowOpacity:0.1, shadowRadius:8 }}>
          <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:16 }}>Add Chapter</Text>
          <Text style={{ color: colors.textMuted, marginTop:8 }}>Title</Text>
          <TextInput accessibilityLabel="Chapter title" placeholder="Chapter title" value={chapterTitle} onChangeText={setChapterTitle} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal, marginTop:6, marginBottom:8 }} />
          <Text style={{ color: colors.textMuted }}>Description</Text>
          <TextInput accessibilityLabel="Chapter description" placeholder="Optional description" value={chapterDescription} onChangeText={setChapterDescription} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal, marginTop:6, marginBottom:12 }} />
          <View style={{ flexDirection:'row', gap:8 }}>
            <Button title={creatingChapter ? 'Saving…' : 'Save Chapter'} disabled={creatingChapter} onPress={async () => {
              if (!token || !courseId || creatingChapter) return;
              const trimmedTitle = chapterTitle.trim();
              if (!trimmedTitle) {
                Alert.alert('Validation', 'Chapter title is required.');
                return;
              }
              const nextSequence = Math.max(0, ...chapters.map(c => c.sequence ?? 0)) + 1;
              setCreatingChapter(true);
              try {
                const created = await createChapter(courseId, {
                  sequence: nextSequence,
                  title: trimmedTitle,
                  description: chapterDescription.trim() || null,
                }, token);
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
            }} />
            <Button title="Cancel" onPress={() => { setShowChapterSheet(false); setChapterTitle(''); setChapterDescription(''); }} variant='outline' />
          </View>
        </View>
      )}
      {showBlockSheet && (
        <View style={{ position:'absolute', left:0, right:0, bottom:0, backgroundColor: colors.surface, borderTopLeftRadius:16, borderTopRightRadius:16, padding:16, paddingBottom:16+insets.bottom, shadowColor:'#000', shadowOpacity:0.1, shadowRadius:8 }}>
          <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:16 }}>Add Block</Text>
          <Text style={{ color: colors.textMuted, marginTop:8 }}>Choose Session</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap:8, paddingVertical:8 }}>
            {(selectedWeekId ? (weekSessions[selectedWeekId] || []) : []).map(s => (
              <Pressable key={s.id} onPress={() => setBlockSheetSessionId(s.id)} style={{ paddingVertical:6, paddingHorizontal:12, borderRadius:16, borderWidth:1, borderColor: blockSheetSessionId===s.id ? colors.primary : colors.borderSubtle, backgroundColor: blockSheetSessionId===s.id ? colors.primary : colors.surface }}>
                <Text style={{ color: blockSheetSessionId===s.id ? colors.bg : colors.textSubtle, fontWeight:'700' }}>{s.title}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={{ color: colors.textMuted }}>Heading</Text>
          <TextInput placeholder="Optional heading" value={blockHeading} onChangeText={setBlockHeading} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal, marginTop:6, marginBottom:12 }} />
          <View style={{ flexDirection:'row', gap:8 }}>
            <Button title="Save" onPress={async () => {
              if (!token || !blockSheetSessionId) return;
              await createBlock(blockSheetSessionId, { block_type: 'summary', heading: blockHeading || undefined }, token);
              setShowBlockSheet(false);
              setBlockHeading('');
            }} />
            <Button title="Cancel" onPress={() => { setShowBlockSheet(false); setBlockHeading(''); }} variant='outline' />
          </View>
        </View>
      )}
    </ScrollView>
  );
}
