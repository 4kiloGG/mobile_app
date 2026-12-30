import React, { useEffect, useMemo } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useCourseContext } from '@/contexts/CourseContext';
import { useThemeTokens } from '@/contexts/ThemeContext';

export default function CourseSessionDetailScreen() {
  const { offeringId: offeringIdParam, sessionId } = useLocalSearchParams<{
    offeringId?: string;
    sessionId?: string;
  }>();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const {
    offeringId,
    setOffering,
    hydrated,
    scheduleLoading,
    scheduleError,
    refreshSchedule,
    sessionMap,
  } = useCourseContext();

  const resolvedOfferingId = useMemo(
    () => offeringIdParam ?? offeringId ?? null,
    [offeringId, offeringIdParam],
  );
  const awaitingHydration = !hydrated && !offeringIdParam;
  const horizontalPad = spacing?.[4] ?? 16;

  useEffect(() => {
    if (resolvedOfferingId && resolvedOfferingId !== offeringId) {
      setOffering(resolvedOfferingId);
    }
  }, [offeringId, resolvedOfferingId, setOffering]);

  const match = sessionId ? sessionMap[sessionId]?.entry : undefined;
  const parentWeek = sessionId ? sessionMap[sessionId]?.week : undefined;

  const header = (
    <ProfessionalHeader
      title="Session Detail"
      subtitle={
        parentWeek
          ? `Week ${parentWeek.week_number}${parentWeek.title ? ` – ${parentWeek.title}` : ''}`
          : 'Class session overview'
      }
      icon="document-text-outline"
      onBack={() => router.back()}
    />
  );

  if (awaitingHydration || (scheduleLoading && !match)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <ListSkeleton count={3} />
        </View>
      </View>
    );
  }

  if (!resolvedOfferingId || !sessionId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <EmptyState
            icon="document-text-outline"
            title="Session unavailable"
            description="Launch this screen with both a schedule identifier and a session id."
          />
        </View>
      </View>
    );
  }

  if (scheduleError && !match) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <LoadError message={scheduleError.message} onRetry={() => void refreshSchedule()} />
        </View>
      </View>
    );
  }

  if (!match) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <EmptyState
            icon="search-outline"
            title="Session not found"
            description="No session found for the supplied identifier."
          />
        </View>
      </View>
    );
  }

  const { session, chapter, blocks } = match;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={scheduleLoading}
            onRefresh={() => void refreshSchedule()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Card padded style={{ gap: 8, borderWidth: 1, borderColor: colors.borderSubtle }}>
          <Typography variant="headingSm" style={{ color: colors.charcoal }}>
            {session.session_title ?? chapter.title}
          </Typography>
          {session.session_overview ? (
            <Typography variant="bodySmMuted">{session.session_overview}</Typography>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
            <StatusBadge label={`Segment ${session.sequence_in_week}`} tone="info" />
            {session.is_final_segment ? (
              <StatusBadge label="Final segment" tone="success" />
            ) : null}
          </View>
        </Card>

        <Card padded style={{ gap: 8, borderWidth: 1, borderColor: colors.borderSubtle }}>
          <Typography variant="headingSm" style={{ color: colors.charcoal }}>
            Chapter
          </Typography>
          <Typography variant="body" style={{ color: colors.charcoal }}>
            {chapter.title}
          </Typography>
          {chapter.description ? (
            <Typography variant="bodySmMuted">{chapter.description}</Typography>
          ) : null}
          {Array.isArray(chapter.learning_objectives) && chapter.learning_objectives.length > 0 ? (
            <View style={{ gap: 4, marginTop: 4 }}>
              {chapter.learning_objectives.map((objective, idx) => (
                <Typography key={idx} variant="bodySmMuted">
                  • {objective}
                </Typography>
              ))}
            </View>
          ) : null}
        </Card>

        <View style={{ gap: 10 }}>
          <Typography variant="headingSm" style={{ color: colors.charcoal }}>
            Session Blocks
          </Typography>
          {blocks.length > 0 ? (
            blocks.map((block) => (
              <Card
                key={block.id}
                padded
                style={{ borderWidth: 1, borderColor: colors.borderSubtle, gap: 8 }}
              >
                <StatusBadge label={block.block_type} tone="neutral" />
                {block.heading ? (
                  <Typography variant="body" style={{ color: colors.charcoal }}>
                    {block.heading}
                  </Typography>
                ) : null}
                {block.resources?.length ? (
                  <View style={{ gap: 4 }}>
                    {block.resources.map((resource) => (
                      <Typography key={resource.id} variant="bodySmMuted">
                        {resource.title} ({resource.resource_type})
                      </Typography>
                    ))}
                  </View>
                ) : null}
              </Card>
            ))
          ) : (
            <EmptyState
              icon="layers-outline"
              title="No blocks yet"
              description="No blocks configured yet."
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}
