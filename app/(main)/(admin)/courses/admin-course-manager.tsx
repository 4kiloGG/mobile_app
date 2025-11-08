import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TextInput, Image, Pressable, FlatList, Modal } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { createCourse, uploadCourseMedia, listEnrollments, enrollStudents, getCourseResources, createCourseResource } from '@/services/courses';
import QRCodeGenerator from '@/components/QRCodeGenerator';
import ManualAttendanceForm from '@/components/ManualAttendanceForm';

// Revamped admin course manager: list courses -> add (+) opens modal (create + enroll). Resource upload moved to per-course manage screen.
export default function AdminCourseManagerScreen() {
  const { token, isAdmin } = useAuth();
  const { colors } = useThemeTokens();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  // Modal & list state
  const [courses, setCourses] = useState<any[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [enrollStudentIds, setEnrollStudentIds] = useState('');
  const [enrollLoading, setEnrollLoading] = useState(false);
  // enrollment search / bulk
  const [studentSearch, setStudentSearch] = useState('');
  const [studentResults, setStudentResults] = useState<any[]>([]);
  const [searchingStudents, setSearchingStudents] = useState(false);
  const [bulkYear, setBulkYear] = useState<string | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  // Resource state (merged from manage screen)
  const [resources, setResources] = useState<any[]>([]);
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [showResources, setShowResources] = useState(false);
  const [showEditCourse, setShowEditCourse] = useState(false);
  const [showEnrollments, setShowEnrollments] = useState(false);
  const [resourceTitle, setResourceTitle] = useState('');
  const [sessionDate, setSessionDate] = useState('');
  const [audioUploading, setAudioUploading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [creatingResource, setCreatingResource] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  // QR Code state
  const [showQRGenerator, setShowQRGenerator] = useState(false);
  // Manual Attendance state
  const [showManualAttendance, setShowManualAttendance] = useState(false);

  if (!isAdmin) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><Text style={{ color: colors.textMuted }}>Admin only</Text></View>;

  async function loadCourses() {
    if (!token) return;
    setLoadingCourses(true); setError(null);
    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL}/courses/`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(await res.text() || 'Failed');
      const data = await res.json();
      setCourses(data.items || []);
    } catch (e: any) { setError(e?.message || 'Failed to load'); }
    finally { setLoadingCourses(false); }
  }

  useEffect(() => { loadCourses(); }, [token]);

  async function handleCreateCourse() {
    if (!token || !title.trim()) return;
    setCreating(true); setMessage(null);
    try {
      const res: any = await createCourse(token, { title: title.trim(), description: description.trim() || undefined, cover_image_url: coverUrl || undefined });
      setCourseId(res.course.id);
      await loadCourses();
      setMessage('Course created');
    } catch (e: any) { setMessage(e?.message || 'Failed to create course'); }
    finally { setCreating(false); }
  }

  async function pickCover() {
    if (!token) return;
    const img = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (img.canceled || !img.assets?.length) return;
    const asset = img.assets[0];
    setCoverUploading(true); setMessage(null);
    try {
      const up = await uploadCourseMedia(token, { uri: asset.uri, name: asset.fileName || 'cover.jpg', type: asset.mimeType || 'image/jpeg' });
      setCoverUrl(up.url);
      setMessage('Cover uploaded');
    } catch (e: any) { setMessage(e?.message || 'Cover upload failed'); }
    finally { setCoverUploading(false); }
  }

  // --- Student search / bulk ---
  async function searchStudentsByName(name: string) {
    if (!token || !name.trim()) { setStudentResults([]); return; }
    setSearchingStudents(true);
    try {
      const url = `${process.env.EXPO_PUBLIC_API_BASE_URL}/students/?search=${encodeURIComponent(name.trim())}&limit=20`;
      const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!r.ok) throw new Error(await r.text() || 'fail');
      const j = await r.json();
      setStudentResults(j.items || []);
    } catch { setStudentResults([]); }
    finally { setSearchingStudents(false); }
  }

  async function refreshEnrollments(targetId?: string) {
    const cid = targetId || courseId;
    if (!token || !cid) return;
    setEnrollmentsLoading(true);
    try { const res: any = await listEnrollments(token, cid); setEnrollments(res.items || []); } finally { setEnrollmentsLoading(false); }
  }

  // Auto refresh when courseId set & modal opened
  useEffect(() => {
    if (showCreate && courseId) {
      refreshEnrollments(courseId);
    }
  }, [showCreate, courseId]);

  async function handleEnroll() {
    if (!token || !courseId || !enrollStudentIds.trim()) return;
    setEnrollLoading(true);
    try {
      const ids = enrollStudentIds.split(/[\s,]+/).map(s => s.trim()).filter(Boolean);
      if (!ids.length) return;
      await enrollStudents(token, courseId, ids);
      setEnrollStudentIds('');
      refreshEnrollments();
    } finally { setEnrollLoading(false); }
  }

  async function bulkAddByYear(year: string) {
    if (!token || !courseId) return;
  setBulkLoading(true); setBulkYear(year);
    try {
      // fetch limited students by academic_year (paginate if needed later)
      const url = `${process.env.EXPO_PUBLIC_API_BASE_URL}/students/?academic_year=${encodeURIComponent(year)}&limit=500`;
      const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (r.ok) {
        const j = await r.json();
        const ids = (j.items || []).map((s: any) => s.id);
        if (ids.length) await enrollStudents(token, courseId, ids);
        await refreshEnrollments();
      }
    } finally { setBulkLoading(false); }
  }

  // --- Resource helpers ---
  async function refreshResources() {
    if (!token || !courseId) return;
    setResourcesLoading(true);
    try {
      const res: any = await getCourseResources(token, courseId);
      setResources(res.items || []);
    } finally { setResourcesLoading(false); }
  }

  async function pickAudio() {
    if (!token || !courseId) return;
    const doc = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, type: 'audio/*' });
    if (doc.canceled || !doc.assets?.length) return;
    const asset = doc.assets[0];
    setAudioUploading(true);
    try {
      const up = await uploadCourseMedia(token, { uri: asset.uri, name: asset.name, type: asset.mimeType || 'audio/mpeg' }, courseId);
      setAudioUrl(up.url);
    } finally { setAudioUploading(false); }
  }

  function onPickDate(_e: any, date?: Date) {
    setShowDatePicker(false);
    if (date) setSessionDate(date.toISOString().slice(0,10));
  }

  async function saveResource() {
    if (!token || !courseId || !audioUrl) return;
    setCreatingResource(true);
    try {
      await createCourseResource(token, courseId, {
        title: resourceTitle.trim() || 'Untitled',
        resource_type: 'audio',
        url: audioUrl,
        session_date: sessionDate || undefined,
        metadata: {},
      });
      setResourceTitle(''); setSessionDate(''); setAudioUrl(null);
      await refreshResources();
    } finally { setCreatingResource(false); }
  }

  // When a course is selected, pre-load resources
  useEffect(() => { if (courseId && showCreate) { refreshResources(); } }, [courseId, showCreate]);

  return (
    <View style={{ flex:1, backgroundColor: colors.bg }}>
      <View style={{ padding:16, flexDirection:'row', alignItems:'center', justifyContent:'space-between' }}>
        <Text style={{ fontSize:20, fontWeight:'600', color: colors.charcoal }}>Course Manager</Text>
        <Pressable onPress={() => { setShowCreate(true); setMessage(null); }}>
          <Text style={{ fontSize:28, color: colors.primary }}>＋</Text>
        </Pressable>
      </View>
      {error && <Text style={{ color: colors.danger, paddingHorizontal:16 }}>{error}</Text>}
      <FlatList
        data={courses}
        keyExtractor={c => c.id}
        contentContainerStyle={{ paddingHorizontal:16, paddingBottom:120 }}
        refreshing={loadingCourses}
        onRefresh={loadCourses}
        renderItem={({ item }) => (
          <Pressable onPress={async () => { setCourseId(item.id); setShowCreate(true); setTitle(item.title); setDescription(item.description || ''); setCoverUrl(item.cover_image_url || null); setEnrollments([]); await refreshEnrollments(item.id); }}>
            <Card padded style={{ marginBottom:12, borderColor: colors.borderSubtle, borderWidth:1 }}>
              <Text style={{ fontWeight:'600', color: colors.charcoal }}>{item.code}</Text>
              <Text style={{ color: colors.textMuted }}>{item.title}</Text>
              <Text style={{ color: colors.textMuted, fontSize:12 }}>{item.status}</Text>
            </Card>
          </Pressable>
        )}
        ListEmptyComponent={!loadingCourses ? <Text style={{ color: colors.textMuted, padding:16 }}>No courses yet.</Text> : null}
      />

      <Modal visible={showCreate} animationType='slide'>
        <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ padding:16 }}>
          <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <Text style={{ fontSize:18, fontWeight:'600', color: colors.charcoal }}>{courseId ? 'Course Overview' : 'Create Course'}</Text>
            <Pressable onPress={() => { setShowCreate(false); setCourseId(null); setTitle(''); setDescription(''); setCoverUrl(null); setEnrollments([]); setResources([]); }}><Text style={{ color: colors.primary, fontSize:16 }}>Close</Text></Pressable>
          </View>
          {message && <Text style={{ color: colors.primary, marginBottom:8 }}>{message}</Text>}
          {!courseId && (
            <Card padded style={{ borderColor: colors.borderSubtle, borderWidth:1 }}>
              <Text style={{ color: colors.charcoal, fontWeight:'600', marginBottom:8 }}>New Course</Text>
              {coverUrl && <Image source={{ uri: coverUrl }} style={{ width:'100%', height:140, borderRadius:8, marginBottom:8 }} />}
              <TextInput placeholder='Title' value={title} onChangeText={setTitle} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, color: colors.charcoal, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, marginBottom:8 }} />
              <TextInput placeholder='Description' value={description} onChangeText={setDescription} multiline placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, color: colors.charcoal, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, minHeight:70 }} />
              <View style={{ flexDirection:'row', gap:12, marginTop:8 }}>
                <Button title={coverUploading ? 'Uploading…' : 'Upload Cover'} onPress={pickCover} loading={coverUploading} variant='outline' />
                <Button title={creating ? 'Creating…' : 'Create'} onPress={handleCreateCourse} loading={creating} disabled={creating || !title.trim()} />
              </View>
            </Card>
          )}
          {courseId && (
            <Card padded style={{ borderColor: colors.borderSubtle, borderWidth:1 }}>
              {coverUrl && <Image source={{ uri: coverUrl }} style={{ width:'100%', height:140, borderRadius:10, marginBottom:12 }} />}
              <Text style={{ fontSize:16, fontWeight:'600', color: colors.charcoal, marginBottom:4 }}>{title}</Text>
              <Text style={{ color: colors.textMuted, marginBottom:12 }} numberOfLines={4}>{description || 'No description yet.'}</Text>
              <View style={{ flexDirection:'row', flexWrap:'wrap', gap:8 }}>
                <Button title='Edit Course' variant='outline' onPress={() => setShowEditCourse(true)} />
                <Button title='Manage Enrollments' variant='outline' onPress={() => { setShowEnrollments(true); refreshEnrollments(); }} />
                <Button title='Resources' variant='outline' onPress={() => { setShowResources(true); refreshResources(); }} />
                <Button title='Generate QR' variant='outline' onPress={() => setShowQRGenerator(true)} />
                <Button title='Manual Attendance' variant='outline' onPress={() => setShowManualAttendance(true)} />
              </View>
              <View style={{ flexDirection:'row', gap:16, marginTop:14 }}>
                <Text style={{ color: colors.textMuted, fontSize:12 }}>Enrollments: {enrollments.length}</Text>
                <Text style={{ color: colors.textMuted, fontSize:12 }}>Resources: {resources.length}</Text>
              </View>
            </Card>
          )}
        </ScrollView>
      </Modal>

      {/* Edit Course Modal */}
      <Modal visible={showEditCourse} animationType='slide'>
        <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ padding:16 }}>
          <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <Text style={{ fontSize:18, fontWeight:'600', color: colors.charcoal }}>Edit Course</Text>
            <Pressable onPress={() => setShowEditCourse(false)}><Text style={{ color: colors.primary, fontSize:16 }}>Close</Text></Pressable>
          </View>
          {coverUrl && <Image source={{ uri: coverUrl }} style={{ width:'100%', height:150, borderRadius:10, marginBottom:12 }} />}
          <TextInput placeholder='Title' value={title} onChangeText={setTitle} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:10, color: colors.charcoal, marginBottom:12 }} />
          <TextInput placeholder='Description' value={description} onChangeText={setDescription} multiline placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:10, minHeight:140, color: colors.charcoal }} />
          <View style={{ flexDirection:'row', gap:12, marginTop:16 }}>
            <Button title={coverUploading ? 'Uploading…' : 'Change Cover'} onPress={pickCover} loading={coverUploading} variant='outline' />
            <Button title='Save' onPress={async () => { if (!token || !courseId) return; setCreating(true); try { await fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL}/courses/${courseId}`, { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify({ title: title.trim(), description: description.trim() || undefined, cover_image_url: coverUrl || undefined }) }); await loadCourses(); } finally { setCreating(false); } setShowEditCourse(false); }} loading={creating} />
          </View>
        </ScrollView>
      </Modal>

      {/* Enrollments Modal */}
      <Modal visible={showEnrollments} animationType='slide'>
        <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ padding:16 }}>
          <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <Text style={{ fontSize:18, fontWeight:'600', color: colors.charcoal }}>Enrollments</Text>
            <Pressable onPress={() => setShowEnrollments(false)}><Text style={{ color: colors.primary, fontSize:16 }}>Close</Text></Pressable>
          </View>
          {!courseId && <Text style={{ color: colors.textMuted }}>Select a course first.</Text>}
          {courseId && (
            <>
              <TextInput placeholder='Student IDs (space/comma)' value={enrollStudentIds} onChangeText={setEnrollStudentIds} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:10, color: colors.charcoal, marginBottom:8 }} />
              <View style={{ flexDirection:'row', gap:8, marginBottom:12 }}>
                <Button title={enrollLoading ? 'Adding…' : 'Add'} onPress={handleEnroll} loading={enrollLoading} />
                <Button title='Refresh' onPress={() => refreshEnrollments()} variant='outline' />
              </View>
              <Text style={{ fontWeight:'600', color: colors.charcoal, marginBottom:4 }}>Search Student</Text>
              <TextInput placeholder='Search name' value={studentSearch} onChangeText={(t)=>{ setStudentSearch(t); searchStudentsByName(t); }} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:10, color: colors.charcoal, marginBottom:8 }} />
              {searchingStudents && <Text style={{ color: colors.textMuted, fontSize:12 }}>Searching…</Text>}
              {studentResults.slice(0,10).map(s => (
                <Pressable key={s.id} onPress={async () => { await enrollStudents(token!, courseId, [s.id]); await refreshEnrollments(); }} style={{ paddingVertical:6 }}>
                  <Text style={{ color: colors.charcoal }}>{s.full_name || s.id}</Text>
                  <Text style={{ color: colors.textMuted, fontSize:12 }}>{s.academic_year || '-'}</Text>
                </Pressable>
              ))}
              <View style={{ flexDirection:'row', flexWrap:'wrap', gap:8, marginTop:12 }}>
                {['freshman','sophomore','junior','senior'].map(yr => (
                  <Button key={yr} title={bulkLoading && bulkYear===yr ? 'Adding…' : yr} onPress={()=>bulkAddByYear(yr)} variant='outline' disabled={bulkLoading} />
                ))}
              </View>
              <View style={{ marginTop:16 }}>
                <Text style={{ fontWeight:'600', color: colors.charcoal, marginBottom:4 }}>Current Enrollments</Text>
                {enrollmentsLoading && <Text style={{ color: colors.textMuted }}>Loading…</Text>}
                {!enrollmentsLoading && enrollments.length === 0 && <Text style={{ color: colors.textMuted }}>None yet.</Text>}
                {enrollments.map(e => (
                  <View key={e.id} style={{ paddingVertical:6, borderBottomColor: colors.borderSubtle, borderBottomWidth:1, flexDirection:'row', justifyContent:'space-between', alignItems:'center' }}>
                    <View>
                      <Text style={{ color: colors.charcoal }}>{e.student_name || e.student_id}</Text>
                      <Text style={{ color: colors.textMuted, fontSize:12 }}>{(e.academic_year || '').toString()} • {e.completed_at ? 'Completed' : 'In Progress'}</Text>
                    </View>
                    <Pressable onPress={async () => { if (!token) return; try { await fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL}/courses/${courseId}/enrollments/${e.id}`, { method:'DELETE', headers:{ Authorization:`Bearer ${token}` }}); await refreshEnrollments(); } catch {} }}>
                      <Text style={{ color: colors.danger, fontSize:12 }}>Delete</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </Modal>

  {/* Resources Modal (list + add) */}
      <Modal visible={showResources} animationType='slide' onShow={() => { refreshResources(); }}>
        <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ padding:16 }}>
          <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <Text style={{ fontSize:18, fontWeight:'600', color: colors.charcoal }}>Resources</Text>
            <Pressable onPress={() => setShowResources(false)}><Text style={{ color: colors.primary, fontSize:16 }}>Close</Text></Pressable>
          </View>
          {!courseId && <Text style={{ color: colors.textMuted }}>Select a course first.</Text>}
          {courseId && (
            <>
              <Text style={{ fontWeight:'600', color: colors.charcoal, marginBottom:8 }}>Add New</Text>
              <TextInput placeholder='Resource title' value={resourceTitle} onChangeText={setResourceTitle} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:10, color: colors.charcoal, marginBottom:12 }} />
              <View style={{ flexDirection:'row', alignItems:'center', gap:8, marginBottom:12 }}>
                <TextInput placeholder='Session Date YYYY-MM-DD' value={sessionDate} onChangeText={setSessionDate} placeholderTextColor={colors.textMuted} style={{ flex:1, backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:10, color: colors.charcoal }} />
                <Button title='Pick' onPress={() => setShowDatePicker(true)} variant='outline' />
              </View>
              {showDatePicker && <DateTimePicker value={sessionDate ? new Date(sessionDate) : new Date()} mode='date' onChange={onPickDate} />}
              {audioUrl && <Text style={{ color: colors.textMuted, fontSize:12, marginBottom:8 }}>Audio chosen ✓</Text>}
              <View style={{ flexDirection:'row', gap:12, marginBottom:16 }}>
                <Button title={audioUploading ? 'Uploading…' : 'Pick Audio'} onPress={pickAudio} loading={audioUploading} variant='outline' />
                <Button title={creatingResource ? 'Saving…' : 'Save'} onPress={async () => { await saveResource(); }} disabled={!audioUrl || creatingResource} loading={creatingResource} />
              </View>
              <Text style={{ fontWeight:'600', color: colors.charcoal, marginBottom:8 }}>Existing</Text>
              {resourcesLoading && <Text style={{ color: colors.textMuted }}>Loading…</Text>}
              {!resourcesLoading && resources.length === 0 && <Text style={{ color: colors.textMuted }}>No resources yet.</Text>}
              {resources.map(resource => (
                <Card key={resource.id} padded style={{ marginBottom:12, borderColor: colors.borderSubtle, borderWidth:1 }}>
                  <Text style={{ fontWeight:'600', color: colors.charcoal }}>{resource.title}</Text>
                  <Text style={{ color: colors.textMuted, fontSize:12 }}>{resource.session_date || 'No Date'} • {new Date(resource.created_at).toLocaleDateString()}</Text>
                </Card>
              ))}
            </>
          )}
        </ScrollView>
      </Modal>

      {/* QR Code Generator Modal */}
      {courseId && token && (
        <QRCodeGenerator
          visible={showQRGenerator}
          onClose={() => setShowQRGenerator(false)}
          targetType="course"
          targetId={courseId}
          targetTitle={title}
          token={token}
        />
      )}

      {/* Manual Attendance Form */}
      {token && (
        <ManualAttendanceForm
          visible={showManualAttendance}
          onClose={() => setShowManualAttendance(false)}
          token={token}
        />
      )}
    </View>
  );
}
