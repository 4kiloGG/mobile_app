import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { Typography } from '@/components/primitives/Typography';
import {
  listMyRegistrationRequests,
  respondToRegistrationRequest,
} from '@/services/course-runs';
import { reloadAfterRegistration } from '@/hooks/useCourseRegistration';
import type { CourseRegistrationRequestItem } from '@/schemas/course-runs';

export default function CourseInvitationsScreen() {
  const { token } = useAuth();
  const client = useQueryClient();
  const { colors, spacing } = useThemeTokens();
  const [items, setItems] = useState<CourseRegistrationRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const list = await listMyRegistrationRequests(token);
      setItems(list);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load course invitations');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRespond = async (item: CourseRegistrationRequestItem, decision: 'accept' | 'decline') => {
    if (!token) return;
    setBusyId(item.id);
    try {
      await respondToRegistrationRequest(token, item.id, decision);
      if (decision === 'accept') reloadAfterRegistration(client);
      await load();
      Alert.alert(
        decision === 'accept' ? 'Registered' : 'Declined',
        decision === 'accept'
          ? `You are now registered for ${item.course_title || 'this course'}.`
          : 'You declined this registration request.'
      );
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to respond to invitation');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}
      contentContainerStyle={{ padding: 20, gap: spacing[4], paddingBottom: 72 }}
    >
      <Typography variant="headingLg">Course Invitations</Typography>

      {loading ? (
        <ActivityIndicator />
      ) : items.length === 0 ? (
        <Card padded>
          <Typography variant="bodySmMuted">No course registration requests right now.</Typography>
        </Card>
      ) : (
        items.map(item => (
          <Card key={item.id} padded style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="headingSm">{item.course_title || item.course_id}</Typography>
              <Typography variant="bodySmMuted" style={{ textTransform: 'capitalize' }}>
                {item.status}
              </Typography>
            </View>
            <Typography variant="bodySmMuted">
              {[
                item.ec_year != null ? `${item.ec_year} E.C.` : null,
                item.batch_year != null ? `Batch ${item.batch_year}` : 'All batches',
              ]
                .filter(Boolean)
                .join(' · ')}
            </Typography>
            {item.note ? <Typography variant="bodySm">{item.note}</Typography> : null}
            {item.status === 'pending' ? (
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                <Button
                  title="Accept"
                  loading={busyId === item.id}
                  disabled={busyId !== null}
                  onPress={() => void handleRespond(item, 'accept')}
                />
                <Button
                  title="Decline"
                  variant="outline"
                  disabled={busyId !== null}
                  onPress={() => void handleRespond(item, 'decline')}
                />
              </View>
            ) : null}
          </Card>
        ))
      )}
    </ScrollView>
  );
}
