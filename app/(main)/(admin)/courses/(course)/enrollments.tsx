import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/primitives/Button';
import { listEnrollments, enrollStudents, removeEnrollment } from '@/services/courses';
import { formatMemberIdentity } from '@/utils/ethiopian-calendar';

export default function AdminCourseEnrollments() {
  const { colors } = useThemeTokens();
  const { token } = useAuth();
  const { courseId } = useAdminCourse();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [ids, setIds] = useState('');

  async function refresh() {
    if (!token || !courseId) return;
    setLoading(true);
    try {
      const res = await listEnrollments(token, courseId);
      setItems(res.items || []);
    } finally { setLoading(false); }
  }

  useEffect(() => { refresh(); }, [token, courseId]);

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ padding:16, gap:12 }}>
      <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:18 }}>Enrollments</Text>
      <View style={{ flexDirection:'row', gap:8 }}>
        <TextInput value={ids} onChangeText={setIds} placeholder='Student IDs (space/comma)' placeholderTextColor={colors.textMuted} style={{ flex:1, backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal }} />
        <Button title='Add' onPress={async () => { if (!token || !courseId || !ids.trim()) return; const list = ids.split(/\s|,/).map(s=>s.trim()).filter(Boolean); if (!list.length) return; await enrollStudents(token, courseId, list); setIds(''); await refresh(); }} />
      </View>
      {loading ? <ActivityIndicator/> : null}
      {!loading && items.length === 0 ? <Text style={{ color: colors.textMuted }}>None yet.</Text> : null}
      {items.map(e => (
        <View key={e.id || e.student_id} style={{ paddingVertical:6, borderBottomColor: colors.borderSubtle, borderBottomWidth:1, flexDirection:'row', justifyContent:'space-between', alignItems:'center' }}>
          <View>
            <Text style={{ color: colors.charcoal }}>{e.student_name || e.student_id}</Text>
            <Text style={{ color: colors.textMuted, fontSize:12 }}>{formatMemberIdentity(e.member_id, e.batch_year, e.year_of_study, e.academic_year) || '-'}</Text>
          </View>
          <Pressable onPress={async () => { if (!token || !courseId || !e.id) return; await removeEnrollment(token, courseId, e.id); await refresh(); }}>
            <Text style={{ color: colors.danger, fontSize:12 }}>Remove</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}
