import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo } from 'react';
import { ActivityIndicator, Linking, ScrollView, Text, TouchableOpacity, View } from 'react-native';

import Card from '@/components/primitives/Card';
import { useCourseContext } from '@/contexts/CourseContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useCourseResource } from '@/hooks/useCourseResource';
import { formatCourseContentError } from '@/utils/course-errors';

function formatDate(value: Date | string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toLocaleString();
}

function formatDuration(seconds: number | null | undefined): string | null {
  if (typeof seconds !== 'number' || Number.isNaN(seconds) || seconds <= 0) {
    return null;
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);
  if (minutes <= 0) {
    return `${remainingSeconds}s`;
  }
  if (remainingSeconds === 0) {
    return `${minutes}m`;
  }
  return `${minutes}m ${remainingSeconds}s`;
}

export default function CourseResourceDetailScreen() {
  const { resourceId: resourceIdParam, courseId: courseIdParam, offeringId: offeringIdParam } = useLocalSearchParams<{
    resourceId?: string;
    courseId?: string;
    offeringId?: string;
  }>();
  const resourceId = resourceIdParam ?? null;
  const { colors } = useThemeTokens();
  const router = useRouter();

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
    if (!resourceId) {
      return null;
    }
    return resources.find((entry) => entry.id === resourceId) ?? null;
  }, [resourceId, resources]);

  const { resource, loading, error, refresh } = useCourseResource(resourceId);

  const detail = resource ?? null;

  const sessionLabel = useMemo(() => {
    if (detail) {
      const data: string[] = [];
      if (typeof detail.week_number === 'number') {
        data.push(`Week ${detail.week_number}`);
      }
      if (typeof detail.session_sequence_in_week === 'number') {
        data.push(`Session ${detail.session_sequence_in_week}`);
      }
      if (detail.session_title) {
        data.push(detail.session_title);
      }
      return data.join(' • ') || null;
    }
    if (inlineResource) {
      const data: string[] = [];
      if (inlineResource.week?.week_number) {
        data.push(`Week ${inlineResource.week.week_number}`);
      }
      if (inlineResource.session?.sequence_in_week) {
        data.push(`Session ${inlineResource.session.sequence_in_week}`);
      }
      if (inlineResource.session?.session_title) {
        data.push(inlineResource.session.session_title);
      }
      return data.join(' • ') || null;
    }
    return null;
  }, [detail, inlineResource]);

  const handleRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  const handleOpenLink = useCallback(() => {
    const url = detail?.url ?? inlineResource?.url ?? null;
    if (!url) {
      return;
    }
    void Linking.openURL(url).catch(() => {
      console.warn('[CourseResourceDetail] Failed to open resource URL:', url);
    });
  }, [detail?.url, inlineResource?.url]);

  const handleViewSession = useCallback(() => {
    const targetSessionId = detail?.session_id ?? inlineResource?.session.id ?? null;
    if (!resolvedOfferingId || !targetSessionId) {
      return;
    }
    router.push({
      pathname: '/(main)/hub/courses/session-detail',
      params: {
        offeringId: resolvedOfferingId,
        sessionId: targetSessionId,
        courseId: resolvedCourseId ?? '',
      },
    });
  }, [detail?.session_id, inlineResource?.session.id, resolvedCourseId, resolvedOfferingId, router]);

  if (awaitingHydration) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!resourceId) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Resource Detail</Text>
        <Text style={{ color: colors.textMuted }}>Launch this screen with a resource identifier.</Text>
      </View>
    );
  }

  if (loading && !detail) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (error && !detail) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Resource Detail</Text>
        <Text style={{ color: colors.textMuted }}>{formatCourseContentError(error)}</Text>
        <TouchableOpacity
          onPress={handleRefresh}
          style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.accent }}
        >
          <Text style={{ color: colors.bg, fontWeight: '600' }}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!detail && !inlineResource) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Resource Detail</Text>
        <Text style={{ color: colors.textMuted }}>No resource data available.</Text>
        <TouchableOpacity
          onPress={handleRefresh}
          style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.accent }}
        >
          <Text style={{ color: colors.bg, fontWeight: '600' }}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const createdAtLabel = formatDate(detail?.created_at as unknown as Date | string | undefined);
  const sessionDateLabel = formatDate(detail?.session_date as unknown as Date | string | undefined);
  const durationLabel = formatDuration(detail?.duration_sec ?? null);
  const resourceTypeLabel = detail?.resource_type ?? inlineResource?.resourceType ?? 'other';
  const description = detail?.description ?? inlineResource?.description ?? inlineResource?.chapter.description ?? null;
  const chapterTitle = detail?.chapter_title ?? inlineResource?.chapter.title ?? null;
  const metadata = detail?.metadata ?? null;
  const hasMetadata = metadata && Object.keys(metadata).length > 0;
  const resourceTitle = detail?.title ?? inlineResource?.title ?? 'Resource';
  const resourceUrl = detail?.url ?? inlineResource?.url ?? null;
  const hasSessionLink = Boolean((detail?.session_id ?? inlineResource?.session.id) && resolvedOfferingId);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Resource Detail</Text>

      <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
        <View style={{ gap: 8 }}>
          <View style={{ gap: 4 }}>
            <Text style={{ color: colors.charcoal, fontSize: 18, fontWeight: '600' }}>{resourceTitle}</Text>
            <Text style={{ color: colors.textMuted, fontWeight: '500' }}>{resourceTypeLabel.toUpperCase()}</Text>
          </View>

          {sessionLabel ? <Text style={{ color: colors.textMuted }}>{sessionLabel}</Text> : null}
          {chapterTitle ? (
            <Text style={{ color: colors.textMuted }}>Chapter: {chapterTitle}</Text>
          ) : null}

          {sessionDateLabel ? (
            <Text style={{ color: colors.textMuted }}>Session date: {sessionDateLabel}</Text>
          ) : null}
          {durationLabel ? (
            <Text style={{ color: colors.textMuted }}>Duration: {durationLabel}</Text>
          ) : null}
          {createdAtLabel ? (
            <Text style={{ color: colors.textMuted }}>Published: {createdAtLabel}</Text>
          ) : null}

          {description ? (
            <Text style={{ color: colors.charcoal }}>{description}</Text>
          ) : null}

          {hasMetadata ? (
            <View style={{ gap: 4 }}>
              <Text style={{ color: colors.charcoal, fontWeight: '600', marginTop: 8 }}>Metadata</Text>
              {Object.entries(metadata!).map(([key, value]) => (
                <Text key={key} style={{ color: colors.textMuted }}>
                  {key}: {typeof value === 'string' ? value : JSON.stringify(value)}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      </Card>

      <View style={{ gap: 12 }}>
        {resourceUrl ? (
          <TouchableOpacity
            onPress={handleOpenLink}
            style={{ padding: 12, borderRadius: 12, backgroundColor: colors.primary }}
          >
            <Text style={{ color: colors.bg, fontWeight: '600', textAlign: 'center' }}>Open Resource</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          disabled={!hasSessionLink}
          onPress={handleViewSession}
          style={{
            padding: 12,
            borderRadius: 12,
            backgroundColor: colors.surfaceAlt,
            opacity: hasSessionLink ? 1 : 0.5,
          }}
        >
          <Text style={{ color: colors.charcoal, fontWeight: '600', textAlign: 'center' }}>View Session</Text>
        </TouchableOpacity>

        {error ? (
          <TouchableOpacity
            onPress={handleRefresh}
            style={{ padding: 12, borderRadius: 12, backgroundColor: colors.accent }}
          >
            <Text style={{ color: colors.bg, fontWeight: '600', textAlign: 'center' }}>Refresh</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </ScrollView>
  );
}
