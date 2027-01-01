import React, { useCallback, useEffect, useMemo } from 'react';
import { Linking, RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import { Button } from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useCourseContext } from '@/contexts/CourseContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useCourseResource } from '@/hooks/useCourseResource';
import { formatCourseContentError } from '@/utils/course-errors';

function formatDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString();
}

function formatDuration(seconds: number | null | undefined): string | null {
  if (typeof seconds !== 'number' || Number.isNaN(seconds) || seconds <= 0) return null;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);
  if (minutes <= 0) return `${remainingSeconds}s`;
  if (remainingSeconds === 0) return `${minutes}m`;
  return `${minutes}m ${remainingSeconds}s`;
}

export default function CourseResourceDetailScreen() {
  const {
    resourceId: resourceIdParam,
    courseId: courseIdParam,
    offeringId: offeringIdParam,
  } = useLocalSearchParams<{
    resourceId?: string;
    courseId?: string;
    offeringId?: string;
  }>();
  const resourceId = resourceIdParam ?? null;
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const horizontalPad = spacing?.[4] ?? 16;

  const {
    courseId,
    offeringId,
    setCourse,
    setOffering,
    hydrated,
    resources,
  } = useCourseContext();

  const resolvedCourseId = courseIdParam ?? courseId ?? null;
  const resolvedOfferingId = offeringIdParam ?? offeringId ?? null;
  const awaitingHydration = !hydrated && !courseIdParam && !offeringIdParam;

  useEffect(() => {
    if (resolvedCourseId && resolvedCourseId !== courseId) {
      setCourse(resolvedCourseId, resolvedOfferingId ?? undefined);
    }
  }, [courseId, resolvedCourseId, resolvedOfferingId, setCourse]);

  useEffect(() => {
    if (resolvedOfferingId && resolvedOfferingId !== offeringId) {
      setOffering(resolvedOfferingId);
    }
  }, [offeringId, resolvedOfferingId, setOffering]);

  const inlineResource = useMemo(() => {
    if (!resourceId) return null;
    return resources.find((entry) => entry.id === resourceId) ?? null;
  }, [resourceId, resources]);

  const { resource, loading, error, refresh } = useCourseResource(resourceId);
  const detail = resource ?? null;

  const sessionLabel = useMemo(() => {
    if (detail) {
      const data: string[] = [];
      if (typeof detail.week_number === 'number') data.push(`Week ${detail.week_number}`);
      if (typeof detail.session_sequence_in_week === 'number') data.push(`Session ${detail.session_sequence_in_week}`);
      if (detail.session_title) data.push(detail.session_title);
      return data.join(' • ') || null;
    }
    if (inlineResource) {
      const data: string[] = [];
      if (inlineResource.week?.week_number) data.push(`Week ${inlineResource.week.week_number}`);
      if (inlineResource.session?.sequence_in_week) data.push(`Session ${inlineResource.session.sequence_in_week}`);
      if (inlineResource.session?.session_title) data.push(inlineResource.session.session_title);
      return data.join(' • ') || null;
    }
    return null;
  }, [detail, inlineResource]);

  const handleRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  const handleOpenLink = useCallback(() => {
    const url = detail?.url ?? inlineResource?.url ?? null;
    if (!url) return;
    void Linking.openURL(url).catch(() => {
      console.warn('[CourseResourceDetail] Failed to open resource URL:', url);
    });
  }, [detail?.url, inlineResource?.url]);

  const handleViewSession = useCallback(() => {
    const targetSessionId = detail?.session_id ?? inlineResource?.session.id ?? null;
    if (!resolvedOfferingId || !targetSessionId) return;
    router.push({
      pathname: '/(main)/hub/courses/session-detail',
      params: {
        offeringId: resolvedOfferingId,
        sessionId: targetSessionId,
        courseId: resolvedCourseId ?? '',
      },
    });
  }, [detail?.session_id, inlineResource?.session.id, resolvedCourseId, resolvedOfferingId, router]);

  const header = (
    <ProfessionalHeader
      title="Resource Detail"
      subtitle={sessionLabel ?? 'Course learning material'}
      icon="folder-open-outline"
      onBack={() => router.back()}
    />
  );

  if (awaitingHydration || (loading && !detail)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <ListSkeleton count={3} />
        </View>
      </View>
    );
  }

  if (!resourceId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <EmptyState
            icon="folder-open-outline"
            title="Resource unavailable"
            description="Launch this screen with a resource identifier."
          />
        </View>
      </View>
    );
  }

  if (error && !detail && !inlineResource) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <LoadError message={formatCourseContentError(error)} onRetry={handleRefresh} />
        </View>
      </View>
    );
  }

  if (!detail && !inlineResource) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <EmptyState
            icon="folder-open-outline"
            title="No resource data"
            description="No resource data available."
            action={<Button title="Retry" variant="outline" size="sm" onPress={handleRefresh} />}
          />
        </View>
      </View>
    );
  }

  const createdAtLabel = formatDate(detail?.created_at as unknown as Date | string | undefined);
  const sessionDateLabel = formatDate(detail?.session_date as unknown as Date | string | undefined);
  const durationLabel = formatDuration(detail?.duration_sec ?? null);
  const resourceTypeLabel = detail?.resource_type ?? inlineResource?.resourceType ?? 'other';
  const description =
    detail?.description ?? inlineResource?.description ?? inlineResource?.chapter.description ?? null;
  const chapterTitle = detail?.chapter_title ?? inlineResource?.chapter.title ?? null;
  const metadata = detail?.metadata ?? null;
  const hasMetadata = metadata && Object.keys(metadata).length > 0;
  const resourceTitle = detail?.title ?? inlineResource?.title ?? 'Resource';
  const resourceUrl = detail?.url ?? inlineResource?.url ?? null;
  const hasSessionLink = Boolean((detail?.session_id ?? inlineResource?.session.id) && resolvedOfferingId);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1, gap: 10 }}>
          <View style={{ gap: 6 }}>
            <Typography variant="headingSm" style={{ color: colors.charcoal }}>
              {resourceTitle}
            </Typography>
            <StatusBadge label={resourceTypeLabel.toUpperCase()} tone="info" />
          </View>

          {sessionLabel ? <Typography variant="bodySmMuted">{sessionLabel}</Typography> : null}
          {chapterTitle ? <Typography variant="bodySmMuted">Chapter: {chapterTitle}</Typography> : null}
          {sessionDateLabel ? (
            <Typography variant="bodySmMuted">Session date: {sessionDateLabel}</Typography>
          ) : null}
          {durationLabel ? (
            <Typography variant="bodySmMuted">Duration: {durationLabel}</Typography>
          ) : null}
          {createdAtLabel ? (
            <Typography variant="bodySmMuted">Published: {createdAtLabel}</Typography>
          ) : null}

          {description ? (
            <Typography variant="body" style={{ color: colors.charcoal }}>
              {description}
            </Typography>
          ) : null}

          {hasMetadata ? (
            <View style={{ gap: 4, marginTop: 4 }}>
              <Typography variant="bodySm" style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
                Metadata
              </Typography>
              {Object.entries(metadata!).map(([key, value]) => (
                <Typography key={key} variant="bodySmMuted">
                  {key}: {typeof value === 'string' ? value : JSON.stringify(value)}
                </Typography>
              ))}
            </View>
          ) : null}
        </Card>

        <View style={{ gap: 10 }}>
          {resourceUrl ? (
            <Button title="Open Resource" variant="solid" fullWidth onPress={handleOpenLink} />
          ) : null}

          <Button
            title="View Session"
            variant="outline"
            fullWidth
            disabled={!hasSessionLink}
            onPress={handleViewSession}
          />

          {error ? (
            <Button title="Refresh" variant="outline" fullWidth onPress={handleRefresh} />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
