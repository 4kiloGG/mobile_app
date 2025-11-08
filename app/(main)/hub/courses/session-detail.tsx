import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { View, Text, ActivityIndicator, ScrollView } from 'react-native';

import { useThemeTokens } from '@/contexts/ThemeContext';
import { useCourseContext } from '@/contexts/CourseContext';

export default function CourseSessionDetailScreen() {
  const { offeringId: offeringIdParam, sessionId } = useLocalSearchParams<{ offeringId?: string; sessionId?: string }>();
  const { colors } = useThemeTokens();
  const {
    offeringId,
    setOffering,
    hydrated,
    scheduleLoading,
    scheduleError,
    sessionMap,
  } = useCourseContext();

  const resolvedOfferingId = useMemo(() => offeringIdParam ?? offeringId ?? null, [offeringId, offeringIdParam]);
  const awaitingHydration = !hydrated && !offeringIdParam;

  useEffect(() => {
    if (resolvedOfferingId && resolvedOfferingId !== offeringId) {
      setOffering(resolvedOfferingId);
    }
  }, [offeringId, resolvedOfferingId, setOffering]);

  if (awaitingHydration) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!resolvedOfferingId || !sessionId) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Session Detail</Text>
        <Text style={{ color: colors.textMuted }}>Launch this screen with both a schedule identifier and a session id.</Text>
      </View>
    );
  }

  if (scheduleLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (scheduleError) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Session Detail</Text>
        <Text style={{ color: colors.textMuted }}>{scheduleError.message}</Text>
      </View>
    );
  }

  const match = sessionId ? sessionMap[sessionId]?.entry : undefined;
  const parentWeek = sessionId ? sessionMap[sessionId]?.week : undefined;

  if (!match) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Session Detail</Text>
        <Text style={{ color: colors.textMuted }}>No session found for the supplied identifier.</Text>
      </View>
    );
  }

  const { session, chapter, blocks } = match;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>{session.session_title ?? chapter.title}</Text>
        {session.session_overview ? (
          <Text style={{ color: colors.textMuted, marginTop: 8 }}>{session.session_overview}</Text>
        ) : null}
        {parentWeek ? (
          <Text style={{ color: colors.textMuted, marginTop: 8 }}>
            Week {parentWeek.week_number}
            {parentWeek.title ? ` – ${parentWeek.title}` : ''}
          </Text>
        ) : null}
        <Text style={{ color: colors.textMuted, marginTop: 12 }}>
          Week segment: {session.sequence_in_week}
          {session.is_final_segment ? ' • Final segment' : ''}
        </Text>
      </View>

      <View style={{ gap: 12 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.charcoal }}>Chapter</Text>
        <Text style={{ color: colors.textMuted }}>{chapter.title}</Text>
        {chapter.description ? (
          <Text style={{ color: colors.textMuted }}>{chapter.description}</Text>
        ) : null}
        {Array.isArray(chapter.learning_objectives) && chapter.learning_objectives.length ? (
          <View style={{ gap: 4 }}>
            {chapter.learning_objectives.map((objective, idx) => (
              <Text key={idx} style={{ color: colors.textMuted }}>
                • {objective}
              </Text>
            ))}
          </View>
        ) : null}
      </View>

      <View style={{ gap: 12 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.charcoal }}>Session Blocks</Text>
        {blocks.length ? (
          blocks.map((block) => (
            <View key={block.id} style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.borderSubtle, gap: 8 }}>
              <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{block.block_type}</Text>
              {block.heading ? <Text style={{ color: colors.textMuted }}>{block.heading}</Text> : null}
              {block.resources?.length ? (
                <View style={{ gap: 4 }}>
                  {block.resources.map((resource) => (
                    <Text key={resource.id} style={{ color: colors.textMuted }}>
                      {resource.title} ({resource.resource_type})
                    </Text>
                  ))}
                </View>
              ) : null}
            </View>
          ))
        ) : (
          <Text style={{ color: colors.textMuted }}>No blocks configured yet.</Text>
        )}
      </View>
    </ScrollView>
  );
}
