import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { reloadAfterRegistration } from '@/hooks/useCourseRegistration';
import type { CourseRegistrationRequestItem } from '@/schemas/course-runs';
import {
  listMyRegistrationRequests,
  respondToRegistrationRequest,
} from '@/services/course-runs';

function invitationTone(status: string): 'success' | 'danger' | 'warning' | 'neutral' {
  if (status === 'accepted') return 'success';
  if (status === 'declined' || status === 'expired') return 'danger';
  if (status === 'pending') return 'warning';
  return 'neutral';
}

export default function CourseInvitationsScreen() {
  const { token } = useAuth();
  const client = useQueryClient();
  const router = useRouter();
  const { colors, spacing } = useThemeTokens();
  const [items, setItems] = useState<CourseRegistrationRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listMyRegistrationRequests(token);
      setItems(list);
    } catch (e: any) {
      setError(e?.message || 'Failed to load course invitations');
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
          : 'You declined this registration request.',
      );
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to respond to invitation');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Course Invitations"
        subtitle="Accept or decline staff course invitations"
        icon="mail-open-outline"
        onBack={() => router.back()}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: horizontalPad, paddingBottom: 72 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && items.length > 0}
            onRefresh={() => void load()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {loading && items.length === 0 ? (
          <ListSkeleton count={3} />
        ) : error && items.length === 0 ? (
          <LoadError message={error} onRetry={() => void load()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="mail-open-outline"
            title="No invitations"
            description="No course registration requests right now."
          />
        ) : (
          items.map(item => (
            <Card key={item.id} padded style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Typography variant="headingSm" style={{ flex: 1 }}>
                  {item.course_title || item.course_id}
                </Typography>
                <StatusBadge
                  label={item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                  tone={invitationTone(item.status)}
                />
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
    </View>
  );
}
