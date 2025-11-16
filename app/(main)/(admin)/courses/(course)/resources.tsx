import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, ScrollView } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { getCourseResources } from '@/services/courses';
import Card from '@/components/primitives/Card';

export default function AdminCourseResources() {
  const { colors } = useThemeTokens();
  const { token } = useAuth();
  const { courseId } = useAdminCourse();
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token || !courseId) return;
    (async () => {
      setLoading(true);
      try {
        const list = await getCourseResources(token, courseId);
        setResources(list.items || []);
      } finally { setLoading(false); }
    })();
  }, [token, courseId]);

  return (
    <ScrollView
      style={{ flex:1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding:16, paddingBottom:24 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:18, marginBottom:12 }}>Resources</Text>
      {loading ? <ActivityIndicator/> : null}
      {!loading && resources.length === 0 ? (
        <Text style={{ color: colors.textMuted }}>No resources yet.</Text>
      ) : null}
      {resources.map(r => (
        <Card key={r.id} padded style={{ marginBottom:12, borderWidth:1, borderColor: colors.borderSubtle }}>
          <Text style={{ color: colors.charcoal, fontWeight:'600' }}>{r.title}</Text>
          <Text style={{ color: colors.textMuted, fontSize:12 }}>{r.resource_type}</Text>
        </Card>
      ))}
    </ScrollView>
  );
}
