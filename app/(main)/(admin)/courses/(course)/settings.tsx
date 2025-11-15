import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Image } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/primitives/Button';
import { getCourseDetail, updateCourse, uploadCourseMedia } from '@/services/courses';

export default function AdminCourseSettings() {
  const { colors } = useThemeTokens();
  const { token } = useAuth();
  const { courseId } = useAdminCourse();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token || !courseId) return;
    (async () => {
      try {
        const det = await getCourseDetail(courseId, token);
        setTitle(det.course.title);
        setDescription(det.course.description || '');
        setCoverUrl(det.course.cover_image_url || null);
      } catch {}
    })();
  }, [token, courseId]);

  return (
    <View style={{ flex:1, backgroundColor: colors.bg, padding:16 }}>
      <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:18, marginBottom:12 }}>Settings</Text>
      {coverUrl && <Image source={{ uri: coverUrl }} style={{ width:'100%', height:140, borderRadius:8, marginBottom:8 }} />}
      <TextInput placeholder='Title' value={title} onChangeText={setTitle} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, color: colors.charcoal, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, marginBottom:8 }} />
      <TextInput placeholder='Description' value={description} onChangeText={setDescription} multiline placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, color: colors.charcoal, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, minHeight:80 }} />
      <View style={{ flexDirection:'row', gap:12, marginTop:8 }}>
        <Button title={saving ? 'Saving…' : 'Save'} onPress={async () => { if (!token || !courseId) return; setSaving(true); try { await updateCourse(token, courseId, { title: title.trim(), description: description.trim() || undefined, cover_image_url: coverUrl || undefined }); } finally { setSaving(false); } }} />
      </View>
    </View>
  );
}
