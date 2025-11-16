import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, TextInput, Modal, Linking, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { setWeekPublish, uploadCourseMedia } from '@/services/courses';
import Button from '@/components/primitives/Button';
import BlockActions from '../components/BlockActions';
import SessionActions from '../components/SessionActions';
import WeekQuizSummaryCard from '../components/WeekQuizSummaryCard';
import WeekQuizEditorSheet from '../components/WeekQuizEditorSheet';
import { useToast } from '@/components/primitives/Toast';
import {
  createWeek,
  createSession,
  createBlock,
  updateSession,
  deleteSession,
  updateBlock,
  deleteBlock,
  attachResource,
  updateResource,
  deleteResource,
} from '@/services/courses/curriculum-admin';
import type { AttachResourcePayload } from '@/services/courses/curriculum-admin';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCurriculumData } from './hooks/useCurriculumData';

const BLOCK_TYPE_OPTIONS = ['summary','notes','discussion','assignment','resource_group','announcement','other'] as const;
const RESOURCE_TYPE_OPTIONS = ['link','pdf','audio','video','image','document','other'] as const;
const RESOURCE_PICKER_TYPES: Record<string, DocumentPicker.DocumentPickerOptions['type']> = {
  pdf: ['application/pdf'],
  document: ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/pdf'],
  audio: ['audio/*'],
  video: ['video/*'],
  image: ['image/*'],
  other: ['*/*'],
};

type BlockResourceSummary = {
  id: string;
  title: string;
  resource_type: string;
  url?: string | null;
  storage_path?: string | null;
  description?: string | null;
  metadata?: Record<string, any> | null;
};

export default function AdminCourseCurriculum() {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeTokens();
  const { token, isAdmin } = useAuth();
  const { show } = useToast();
  const { courseId } = useAdminCourse();
  const {
    offerings,
    offeringsLoading,
    offeringId,
    setOfferingId,
    weeks,
    chapters,
    weekSessions,
    blocksBySession,
    quizSummaries,
    selectedWeekId,
    setSelectedWeekId,
    scheduleLoading,
    refreshSchedule,
  } = useCurriculumData(token, courseId);
  const [showSessionSheet, setShowSessionSheet] = useState(false);
  const [showBlockSheet, setShowBlockSheet] = useState(false);
  // For create/edit block
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [blockType, setBlockType] = useState<'summary'|'notes'|'discussion'|'assignment'|'resource_group'|'announcement'|'other'>('summary');
  // Resource modal state
  const [showResourceSheet, setShowResourceSheet] = useState(false);
  const [resourceBlockId, setResourceBlockId] = useState<string | null>(null);
  const [resourceTitle, setResourceTitle] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [resourceStoragePath, setResourceStoragePath] = useState('');
  const [resourceType, setResourceType] = useState<'link'|'pdf'|'audio'|'video'|'image'|'document'|'other'>('link');
  const [resourceDescription, setResourceDescription] = useState('');
  const [resourceUploadFile, setResourceUploadFile] = useState<{ uri: string; name: string; type: string } | null>(null);
  const [resourceDurationMinutes, setResourceDurationMinutes] = useState('');
  const [resourceSaving, setResourceSaving] = useState(false);
  const [editingResourceId, setEditingResourceId] = useState<string | null>(null);
  const [sessionSheetWeekId, setSessionSheetWeekId] = useState<string | null>(null);
  const [blockSheetSessionId, setBlockSheetSessionId] = useState<string | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [sessionTitle, setSessionTitle] = useState('');
  const [blockHeading, setBlockHeading] = useState('');
  const [publishLoading, setPublishLoading] = useState<string | null>(null);
  const [creatingWeek, setCreatingWeek] = useState(false);
  const [showQuizSheet, setShowQuizSheet] = useState(false);
  const [quizSheetWeekId, setQuizSheetWeekId] = useState<string | null>(null);

  const resetResourceForm = () => {
    setResourceBlockId(null);
    setResourceTitle('');
    setResourceUrl('');
    setResourceStoragePath('');
    setResourceDescription('');
    setResourceType('link');
    setResourceUploadFile(null);
    setResourceDurationMinutes('');
    setEditingResourceId(null);
  };

  const openResourceSheet = (blockId: string, resource?: BlockResourceSummary) => {
    resetResourceForm();
    setResourceBlockId(blockId);
    if (resource) {
      setEditingResourceId(resource.id);
      setResourceTitle(resource.title);
      setResourceDescription(resource.description ?? '');
      setResourceType((resource.resource_type as typeof RESOURCE_TYPE_OPTIONS[number]) || 'link');
      setResourceUrl(resource.url || '');
      setResourceStoragePath(resource.storage_path || '');
      const duration = extractResourceDurationMinutes(resource.metadata || undefined);
      setResourceDurationMinutes(duration ? String(duration) : '');
    }
    setShowResourceSheet(true);
  };

  const closeResourceSheet = () => {
    setShowResourceSheet(false);
    resetResourceForm();
  };

  const handlePickResourceFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: RESOURCE_PICKER_TYPES[resourceType] || '*/*',
        multiple: false,
        copyToCacheDirectory: true,
      });
      const legacyType = (result as any)?.type;
      if ((result as any)?.canceled || legacyType === 'cancel') return;
      const asset = Array.isArray((result as any)?.assets) && (result as any).assets.length
        ? (result as any).assets[0]
        : (result as any);
      const uri = asset?.uri;
      if (!uri) return;
      setResourceUploadFile({
        uri,
        name: asset.name || uri.split('/').pop() || 'upload',
        type: asset.mimeType || asset.type || 'application/octet-stream',
      });
      setResourceStoragePath('');
      setResourceUrl('');
    } catch (error) {
      console.error('Failed to pick resource file', error);
      show('Unable to select file. Please try again.', 'error');
    }
  };

  const handleSaveResource = async () => {
    if (!token || !resourceBlockId) return;
    const title = resourceTitle.trim();
    if (!title) {
      show('Title is required', 'error');
      return;
    }
    const isLink = resourceType === 'link';
    const urlValue = resourceUrl.trim();
    if (isLink && !urlValue) {
      show('URL is required for link resources', 'error');
      return;
    }
    if (!isLink && !resourceUploadFile && !editingResourceId) {
      show('Please pick a file to upload', 'error');
      return;
    }

    setResourceSaving(true);
    try {
      const metadata: Record<string, any> = {};
      const minutesValue = Number(resourceDurationMinutes.trim());
      if (!Number.isNaN(minutesValue) && minutesValue > 0) {
        metadata.estimated_minutes = minutesValue;
      }

      const currentStoragePath = resourceStoragePath.trim();
      let storagePath: string | undefined = isLink ? undefined : (currentStoragePath || undefined);
      let remoteUrl = isLink ? urlValue : (resourceUrl.trim() || undefined);

      if (!isLink && resourceUploadFile) {
        const uploaded = await uploadCourseMedia(token, resourceUploadFile, courseId || undefined);
        const uploadData = uploaded?.data ?? uploaded;
        storagePath = uploadData?.path || uploadData?.storage_path || uploadData?.storagePath || uploadData?.filePath || storagePath;
        remoteUrl = uploadData?.publicUrl || uploadData?.public_url || uploadData?.url || remoteUrl;
        if (uploadData?.metadata && typeof uploadData.metadata === 'object') {
          Object.assign(metadata, uploadData.metadata);
        }
      }

      const payload: AttachResourcePayload = {
        resource_type: resourceType,
        title,
        description: resourceDescription.trim() || undefined,
        url: remoteUrl || undefined,
        storage_path: storagePath,
        metadata: Object.keys(metadata).length ? metadata : undefined,
      };

      if (editingResourceId) {
        await updateResource(editingResourceId, payload, token);
        show('Resource updated', 'success');
      } else {
        await attachResource(resourceBlockId, payload, token);
        show('Resource added', 'success');
      }

      await refreshSchedule();
      closeResourceSheet();
    } catch (error: any) {
      console.error('Failed to save resource', error);
      show(error?.message || 'Unable to save resource', 'error');
    } finally {
      setResourceSaving(false);
    }
  };

  const resourceFileLabel = useMemo(() => {
    if (resourceUploadFile?.name) return resourceUploadFile.name;
    if (resourceStoragePath) {
      const parts = resourceStoragePath.split('/').filter(Boolean);
      return parts.pop() || 'Existing file';
    }
    if (resourceUrl) {
      try {
        const parsed = new URL(resourceUrl);
        const segments = parsed.pathname.split('/').filter(Boolean);
        return segments.pop() || resourceUrl;
      } catch {
        return resourceUrl;
      }
    }
    return 'Choose a file';
  }, [resourceUploadFile, resourceStoragePath, resourceUrl]);

  const quizSheetWeekMeta = useMemo(() => (quizSheetWeekId ? weeks.find((w) => w.id === quizSheetWeekId) ?? null : null), [quizSheetWeekId, weeks]);
  const quizSheetSummary = useMemo(() => (quizSheetWeekId ? quizSummaries[quizSheetWeekId] ?? null : null), [quizSheetWeekId, quizSummaries]);

  const selectedQuizSummary = selectedWeekId ? quizSummaries[selectedWeekId] ?? null : null;

  const closeQuizSheet = useCallback(() => {
    setShowQuizSheet(false);
    setQuizSheetWeekId(null);
  }, []);

  const openQuizSheet = useCallback(
    (weekId: string | null) => {
      if (!weekId) {
        show('Select a week first to manage quizzes.', 'info');
        return;
      }
      setQuizSheetWeekId(weekId);
      setShowQuizSheet(true);
    },
    [show],
  );

  const handleQuizCreate = useCallback(() => {
    openQuizSheet(selectedWeekId);
  }, [openQuizSheet, selectedWeekId]);

  const handleQuizManage = useCallback(() => {
    if (!selectedQuizSummary?.quiz) {
      openQuizSheet(selectedWeekId);
      return;
    }
    openQuizSheet(selectedWeekId);
  }, [openQuizSheet, selectedWeekId, selectedQuizSummary?.quiz]);

  const handleQuizRefresh = useCallback(async () => {
    await refreshSchedule();
  }, [refreshSchedule]);
  // data fetching handled by useCurriculumData hook

  if (!isAdmin) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><Text style={{ color: colors.textMuted }}>Admin only</Text></View>;

  return (
    <ScrollView
      style={{ flex:1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 16 + insets.bottom, gap: 12 }}
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize: 18 }}>Curriculum</Text>
      <Text style={{ color: colors.charcoal, fontWeight:'600' }}>Offering</Text>
      {offeringsLoading ? (
        <ActivityIndicator />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {offerings.map(o => (
            <Pressable key={o.id} onPress={() => setOfferingId(o.id)} style={{ paddingVertical:6, paddingHorizontal:12, borderRadius:16, borderWidth:1, borderColor: o.id===offeringId? colors.primary: colors.borderSubtle, backgroundColor: o.id===offeringId? colors.primary: colors.surface }}>
              <Text style={{ color: o.id===offeringId? colors.bg: colors.textSubtle, fontWeight:'700' }}>{o.label || o.cohort || o.id.slice(0,6)}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
  

      {offeringId ? (
        <View style={{ flexDirection:'row', flexWrap:'wrap', gap:8 }}>
          <Button title={creatingWeek ? 'Adding…' : '+ Week'} onPress={async () => {
            if (!token || !offeringId) return;
            setCreatingWeek(true);
            try {
              const nextNumber = (weeks[weeks.length - 1]?.week_number ?? 0) + 1;
              const created = await createWeek(offeringId, { week_number: nextNumber }, token);
              await refreshSchedule();
              setSelectedWeekId(created.id);
              show('Week added', 'success');
            } catch (error) {
              console.error('Failed to add week', error);
              show('Unable to add week. Please try again.', 'error');
            } finally {
              setCreatingWeek(false);
            }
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
                    await refreshSchedule();
                    show(!cur ? 'Week published' : 'Week reverted to draft', 'success');
                  } catch (error) {
                    console.error('Failed to toggle publish', error);
                    show('Unable to update publish status.', 'error');
                  } finally {
                    setPublishLoading(null);
                  }
                }}
                variant='outline'
              />
            </View>
          ) : null}
          {selectedWeekId ? (
            <WeekQuizSummaryCard
              quizSummary={selectedQuizSummary}
              loading={scheduleLoading}
              onCreate={handleQuizCreate}
              onManage={handleQuizManage}
            />
          ) : null}
          <Button title={'+ Block'} onPress={() => {
            const firstId = selectedWeekId ? (weekSessions[selectedWeekId]?.[0]?.id ?? null) : null;
            setBlockSheetSessionId(firstId);
            setBlockType('summary');
            setEditingBlockId(null);
            setBlockHeading('');
            setShowBlockSheet(true);
          }} variant='outline' />
        </View>
      ) : null}

      {/* Sessions (with nested blocks) for the selected week */}
      {scheduleLoading ? (
        <ActivityIndicator />
      ) : (
        <View style={{ marginTop: 8 }}>
          <Text style={{ color: colors.charcoal, fontWeight:'600', marginBottom: 6 }}>Sessions</Text>
          {selectedWeekId && (weekSessions[selectedWeekId]?.length ?? 0) > 0 ? (
            <View style={{ gap: 8 }}>
              {weekSessions[selectedWeekId]!.map((s, idx) => (
                <View key={s.id} style={{ paddingVertical:16, gap:10, borderTopWidth: idx === 0 ? 0 : StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle }}>
                  <View style={{ flexDirection:'row', alignItems:'center', gap:8 }}>
                    <View style={{ flex:1, height:1, borderStyle:'dashed', borderColor: colors.borderSubtle, borderWidth: StyleSheet.hairlineWidth }} />
                    <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:16, textAlign:'center' }}>{s.title}</Text>
                    <View style={{ flex:1, height:1, borderStyle:'dashed', borderColor: colors.borderSubtle, borderWidth: StyleSheet.hairlineWidth }} />
                    <SessionActions
                      sessionId={s.id}
                      title={s.title}
                      sequence={s.sequence_in_week}
                      onEdit={() => {
                        setSessionSheetWeekId(selectedWeekId);
                        setSelectedChapterId(chapters[0]?.id ?? null);
                        setSessionTitle(s.title);
                        setShowSessionSheet(true);
                      }}
                      onDelete={() => {
                        if (!token) return;
                        Alert.alert('Delete session', 'Are you sure you want to delete this session?', [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: async () => {
                              await deleteSession(s.id, token);
                              show('Session deleted', 'success');
                              await refreshSchedule();
                            },
                          },
                        ]);
                      }}
                    />
                  </View>
                  <Text style={{ textAlign:'center', color: colors.textMuted }}>
                    {s.summary || `Sequence ${s.sequence_in_week}`}
                  </Text>
                  {/* Nested blocks for this session */}
                  <View style={{ gap: 6, paddingLeft: 8 }}>
                    <View style={{ flexDirection:'row', alignItems:'center', justifyContent:'space-between' }}>
                      <Text style={{ color: colors.textMuted, fontWeight:'600' }}>Blocks</Text>
                      <Button
                        title="+ Block"
                        size="sm"
                        variant="outline"
                        onPress={() => {
                          setBlockSheetSessionId(s.id);
                          setEditingBlockId(null);
                          setBlockHeading('');
                          setBlockType('summary');
                          setShowBlockSheet(true);
                        }}
                      />
                    </View>
                    {(blocksBySession[s.id]?.length ?? 0) > 0 ? (
                      blocksBySession[s.id]!.map((b) => (
                        <View key={b.id} style={{ borderWidth:1, borderColor: colors.borderSubtle, backgroundColor: colors.surfaceAlt, borderRadius:10, padding:10, gap:8 }}>
                          <View style={{ flexDirection:'row', alignItems:'center', justifyContent:'space-between' }}>
                            <View>
                              <Text style={{ color: colors.charcoal, fontWeight:'600' }}>{b.heading || b.block_type}</Text>
                              <Text style={{ color: colors.textMuted, fontSize:12 }}>{b.block_type} • Seq {b.sequence}</Text>
                            </View>
                            <BlockActions
                              blockId={b.id}
                              title={b.heading || b.block_type}
                              sequence={b.sequence}
                              onEdit={() => {
                                setBlockSheetSessionId(s.id);
                                setEditingBlockId(b.id);
                                setBlockHeading(b.heading || '');
                                setBlockType(b.block_type as typeof BLOCK_TYPE_OPTIONS[number]);
                                setShowBlockSheet(true);
                              }}
                              onDelete={async () => {
                                if (!token) return;
                                Alert.alert('Delete block', 'Are you sure you want to delete this block?', [
                                  { text: 'Cancel', style: 'cancel' },
                                  {
                                    text: 'Delete',
                                    style: 'destructive',
                                    onPress: async () => {
                                      await deleteBlock(b.id, token);
                                      show('Block deleted', 'success');
                                      await refreshSchedule();
                                    },
                                  },
                                ]);
                              }}
                            />
                          </View>
                          <View style={{ gap: 6 }}>
                            <View style={{ flexDirection:'row', alignItems:'center', justifyContent:'space-between' }}>
                              <Text style={{ color: colors.textMuted, fontWeight:'600' }}>Resources</Text>
                              <Pressable
                                onPress={() => {
                                  openResourceSheet(b.id);
                                }}
                                style={{ paddingVertical:4, paddingHorizontal:8, borderRadius:8, borderWidth:1, borderColor: colors.borderSubtle, backgroundColor: colors.surface }}
                              >
                                <Text style={{ color: colors.textSubtle, fontWeight:'600' }}>+ Resource</Text>
                              </Pressable>
                            </View>
                            {(b.resources?.length ?? 0) > 0 ? (
                              <View style={{ gap: 6 }}>
                                {b.resources!.map((r) => (
                                  <View key={r.id} style={{ flexDirection:'row', alignItems:'center', justifyContent:'space-between', gap:12, paddingVertical:6 }}>
                                    <View style={{ flex:1, gap:4 }}>
                                      <Text style={{ color: colors.charcoal, fontWeight:'600' }}>{r.title}</Text>
                                      <View style={{ flexDirection:'row', flexWrap:'wrap', gap:6 }}>
                                        <View style={{ paddingHorizontal:8, paddingVertical:2, borderRadius:999, borderWidth:1, borderColor: colors.borderSubtle }}>
                                          <Text style={{ color: colors.textMuted, fontSize:12 }}>{labelForResourceType(r.resource_type)}</Text>
                                        </View>
                                        {formatResourceDurationFromMeta(r.metadata)?.length ? (
                                          <View style={{ paddingHorizontal:8, paddingVertical:2, borderRadius:999, borderWidth:1, borderColor: colors.borderSubtle }}>
                                            <Text style={{ color: colors.textMuted, fontSize:12 }}>{formatResourceDurationFromMeta(r.metadata)}</Text>
                                          </View>
                                        ) : null}
                                      </View>
                                      {r.description ? (
                                        <Text style={{ color: colors.textMuted }}>{r.description}</Text>
                                      ) : null}
                                    </View>
                                    <View style={{ flexDirection:'row', gap:6 }}>
                                      {r.url ? (
                                        <Pressable
                                          onPress={() => Linking.openURL(r.url!).catch(()=>{})}
                                          style={{ padding:6, borderRadius:999, borderWidth:1, borderColor: colors.borderSubtle, backgroundColor: colors.surfaceAlt }}
                                        >
                                          <Ionicons name="open-outline" size={18} color={colors.textSubtle} />
                                        </Pressable>
                                      ) : null}
                                      <Pressable
                                        onPress={() => {
                                          openResourceSheet(b.id, r);
                                        }}
                                        style={{ padding:6, borderRadius:999, borderWidth:1, borderColor: colors.borderSubtle, backgroundColor: colors.surfaceAlt }}
                                      >
                                        <Ionicons name="create-outline" size={18} color={colors.textSubtle} />
                                      </Pressable>
                                      <Pressable
                                        onPress={() => {
                                          if (!token) return;
                                          Alert.alert('Remove resource', 'Delete this resource from the session?', [
                                            { text: 'Cancel', style: 'cancel' },
                                            {
                                              text: 'Delete',
                                              style: 'destructive',
                                              onPress: async () => {
                                                await deleteResource(r.id, token);
                                                show('Resource removed', 'success');
                                                await refreshSchedule();
                                              },
                                            },
                                          ]);
                                        }}
                                        style={{ padding:6, borderRadius:999, borderWidth:1, borderColor: colors.borderSubtle, backgroundColor: colors.surfaceAlt }}
                                      >
                                        <Ionicons name="trash-outline" size={18} color={colors.danger || '#d11'} />
                                      </Pressable>
                                    </View>
                                  </View>
                                ))}
                              </View>
                            ) : (
                              <Text style={{ color: colors.textMuted }}>No resources linked to this block.</Text>
                            )}
                          </View>
                        </View>
                      ))
                    ) : (
                      <Text style={{ color: colors.textMuted }}>No blocks yet.</Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Text style={{ color: colors.textMuted }}>No sessions scheduled for this week yet.</Text>
          )}
        </View>
      )}

      {/* Session/Block "sheets" using Modal to avoid clipping under tab bars and allow full-screen overlay */}
      <Modal visible={showSessionSheet} transparent animationType="slide" onRequestClose={() => setShowSessionSheet(false)}>
        <Pressable style={{ flex:1 }} onPress={() => setShowSessionSheet(false)}>
          <View style={{ flex:1, justifyContent:'flex-end' }}>
            <View style={{ backgroundColor: colors.surface, borderTopLeftRadius:16, borderTopRightRadius:16, padding:16, paddingBottom:16+insets.bottom, elevation:12 }}>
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
                  try {
                    await createSession(sessionSheetWeekId, { chapter_id: chapterId, sequence_in_week: nextSeq, session_title: sessionTitle || undefined }, token);
                    await refreshSchedule();
                    show('Session added', 'success');
                    setShowSessionSheet(false);
                    setSessionTitle('');
                  } catch (error) {
                    console.error('Failed to create session', error);
                    show('Unable to add session. Please try again.', 'error');
                  }
                }} /> 
                <Button title="Cancel" onPress={() => { setShowSessionSheet(false); setSessionTitle(''); }} variant='outline' />
              </View>
            </View>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={showBlockSheet} transparent animationType="slide" onRequestClose={() => setShowBlockSheet(false)}>
        <Pressable style={{ flex:1 }} onPress={() => setShowBlockSheet(false)}>
          <View style={{ flex:1, justifyContent:'flex-end' }}>
            <View style={{ backgroundColor: colors.surface, borderTopLeftRadius:16, borderTopRightRadius:16, padding:16, paddingBottom:16+insets.bottom, elevation:12 }}>
              <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:16 }}>{editingBlockId ? 'Edit Block' : 'Add Block'}</Text>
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
              <Text style={{ color: colors.textMuted }}>Block Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap:8, paddingVertical:8 }}>
                {BLOCK_TYPE_OPTIONS.map((type) => (
                  <Pressable
                    key={type}
                    onPress={() => setBlockType(type)}
                    style={{
                      paddingVertical:6,
                      paddingHorizontal:12,
                      borderRadius:16,
                      borderWidth:1,
                      borderColor: blockType===type ? colors.primary : colors.borderSubtle,
                      backgroundColor: blockType===type ? colors.primary : colors.surface,
                    }}
                  >
                    <Text style={{ color: blockType===type ? colors.bg : colors.textSubtle, fontWeight:'700', textTransform:'capitalize' }}>{type.replace('_',' ')}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <View style={{ flexDirection:'row', gap:8 }}>
                <Button title="Save" onPress={async () => {
                  if (!token || !blockSheetSessionId) return;
                  try {
                    if (editingBlockId) {
                      await updateBlock(editingBlockId, { heading: blockHeading || undefined, block_type: blockType }, token);
                      show('Block updated', 'success');
                    } else {
                      await createBlock(blockSheetSessionId, { block_type: blockType, heading: blockHeading || undefined }, token);
                      show('Block added', 'success');
                    }
                    await refreshSchedule();
                    setShowBlockSheet(false);
                    setEditingBlockId(null);
                    setBlockHeading('');
                    setBlockType('summary');
                  } catch (error) {
                    console.error('Failed to save block', error);
                    show('Unable to save block. Please try again.', 'error');
                  }
                }} />
                <Button title="Cancel" onPress={() => { setShowBlockSheet(false); setEditingBlockId(null); setBlockHeading(''); setBlockType('summary'); }} variant='outline' />
              </View>
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* Resource attach modal */}
      <Modal visible={showResourceSheet} transparent animationType="slide" onRequestClose={closeResourceSheet}>
        <Pressable style={{ flex:1 }} onPress={closeResourceSheet}>
          <View style={{ flex:1, justifyContent:'flex-end' }}>
            <View style={{ backgroundColor: colors.surface, borderTopLeftRadius:16, borderTopRightRadius:16, padding:16, paddingBottom:16+insets.bottom, elevation:12 }}>
              <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:16 }}>{editingResourceId ? 'Edit Resource' : 'Attach Resource'}</Text>
              <Text style={{ color: colors.textMuted, marginTop:8 }}>Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap:8, paddingVertical:8 }}>
                {RESOURCE_TYPE_OPTIONS.map(t => (
                  <Pressable key={t} onPress={() => setResourceType(t)} style={{ paddingVertical:6, paddingHorizontal:12, borderRadius:16, borderWidth:1, borderColor: resourceType===t ? colors.primary : colors.borderSubtle, backgroundColor: resourceType===t ? colors.primary : colors.surface }}>
                    <Text style={{ color: resourceType===t ? colors.bg : colors.textSubtle, fontWeight:'700', textTransform:'capitalize' }}>{t}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Text style={{ color: colors.textMuted }}>Title</Text>
              <TextInput placeholder="Resource title" value={resourceTitle} onChangeText={setResourceTitle} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal, marginTop:6, marginBottom:12 }} />
              <Text style={{ color: colors.textMuted }}>Description</Text>
              <TextInput
                placeholder="Optional description"
                value={resourceDescription}
                onChangeText={setResourceDescription}
                placeholderTextColor={colors.textMuted}
                multiline
                style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal, marginTop:6, marginBottom:12, minHeight:68, textAlignVertical:'top' }}
              />
              {resourceType === 'link' ? (
                <>
                  <Text style={{ color: colors.textMuted }}>URL</Text>
                  <TextInput placeholder="https://…" autoCapitalize="none" autoCorrect={false} keyboardType="url" value={resourceUrl} onChangeText={setResourceUrl} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal, marginTop:6, marginBottom:12 }} />
                </>
              ) : (
                <View style={{ marginBottom:12 }}>
                  <Text style={{ color: colors.textMuted }}>Upload</Text>
                  <Pressable
                    onPress={handlePickResourceFile}
                    style={{ marginTop:6, padding:10, borderRadius:10, borderWidth:1, borderColor: colors.borderSubtle, backgroundColor: colors.surfaceAlt, flexDirection:'row', alignItems:'center', gap:8 }}
                  >
                    <Ionicons name="document-attach-outline" size={18} color={colors.textSubtle} />
                    <Text style={{ color: colors.charcoal, flex:1 }} numberOfLines={1}>
                      {resourceFileLabel || 'Select file'}
                    </Text>
                  </Pressable>
                  <Text style={{ color: colors.textMuted, fontSize:12, marginTop:4 }}>
                    {resourceUploadFile
                      ? 'Ready to upload.'
                      : (resourceUrl || resourceStoragePath)
                        ? 'Current file will stay unless you pick a replacement.'
                        : 'Pick a file to upload.'}
                  </Text>
                </View>
              )}
              <Text style={{ color: colors.textMuted }}>Estimated minutes</Text>
              <TextInput
                placeholder="e.g. 5"
                value={resourceDurationMinutes}
                onChangeText={setResourceDurationMinutes}
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal, marginTop:6, marginBottom:12 }}
              />
              <View style={{ flexDirection:'row', gap:8 }}>
                <Button title={resourceSaving ? 'Saving…' : (editingResourceId ? 'Save changes' : 'Attach')} onPress={handleSaveResource} disabled={resourceSaving} />
                <Button title="Cancel" onPress={closeResourceSheet} variant='outline' />
              </View>
            </View>
          </View>
        </Pressable>
      </Modal>

      <WeekQuizEditorSheet
        visible={showQuizSheet}
        onClose={closeQuizSheet}
        token={token}
        weekId={quizSheetWeekId}
        weekLabel={quizSheetWeekMeta ? `Week ${quizSheetWeekMeta.week_number}` : undefined}
        weekPublished={!!quizSheetWeekMeta?.is_published}
        quizSummary={quizSheetSummary}
        onQuizChanged={handleQuizRefresh}
      />
    </ScrollView>
  );
}

function labelForResourceType(type: string): string {
  switch (type) {
    case 'video':
      return 'Video';
    case 'audio':
      return 'Audio';
    case 'pdf':
    case 'document':
      return 'Reading';
    case 'image':
      return 'Image';
    case 'link':
      return 'Link';
    case 'assignment':
      return 'Assignment';
    default:
      return 'Resource';
  }
}

function extractResourceDurationMinutes(meta?: Record<string, any> | null): number | null {
  if (!meta) return null;
  const minuteKeys = ['estimated_minutes', 'duration_min', 'duration_minutes'];
  for (const key of minuteKeys) {
    const value = meta[key];
    if (typeof value === 'number' && !Number.isNaN(value)) return value;
    if (typeof value === 'string' && value.trim()) {
      const parsed = Number(value);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }
  if (typeof meta.duration_sec === 'number' && !Number.isNaN(meta.duration_sec)) {
    return Math.max(1, Math.round(meta.duration_sec / 60));
  }
  if (typeof meta.seconds === 'number' && !Number.isNaN(meta.seconds)) {
    return Math.max(1, Math.round(meta.seconds / 60));
  }
  return null;
}

function formatResourceDurationFromMeta(meta?: Record<string, any>): string | null {
  const minutes = extractResourceDurationMinutes(meta);
  return typeof minutes === 'number' ? `${minutes} min` : null;
}
