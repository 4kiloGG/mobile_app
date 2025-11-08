import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

import { useThemeTokens } from '@/contexts/ThemeContext';
import type { CourseWeekWithSessions, SessionResource } from '@/services/courses';
import type { SessionBlock } from '@/schemas/courses';

interface WeekBrowserProps {
  modules: CourseWeekWithSessions[];
  emptyMessage?: string;
  onSessionPress?: (sessionId: string) => void;
  onResourcePress?: (payload: WeekBrowserResourceSelection) => void;
}

export interface WeekBrowserResourceSelection {
  resourceId: string;
  sessionId: string;
  weekId: string;
  blockId: string;
}

type SessionExpansionState = Record<string, boolean>;

export default function WeekBrowser({
  modules,
  emptyMessage = 'Weekly content will appear here once it is published.',
  onSessionPress,
  onResourcePress,
}: WeekBrowserProps) {
  const { colors } = useThemeTokens();
  const [expandedWeekId, setExpandedWeekId] = useState<string | null>(() => modules[0]?.week.id ?? null);
  const [expandedSessions, setExpandedSessions] = useState<SessionExpansionState>({});

  useEffect(() => {
    if (!modules.length) {
      setExpandedWeekId(null);
      setExpandedSessions({});
      return;
    }

    setExpandedWeekId((prev) => {
      if (prev && modules.some((module) => module.week.id === prev)) {
        return prev;
      }
      return modules[0]?.week.id ?? null;
    });

    setExpandedSessions((prev) => {
      const next: SessionExpansionState = {};
      modules.forEach((module) => {
        module.sessions?.forEach((sessionEntry) => {
          if (prev[sessionEntry.session.id]) {
            next[sessionEntry.session.id] = true;
          }
        });
      });
      return next;
    });
  }, [modules]);

  const toggleWeek = useCallback((weekId: string) => {
    setExpandedWeekId((prev) => (prev === weekId ? null : weekId));
  }, []);

  const toggleSession = useCallback((sessionId: string) => {
    setExpandedSessions((prev) => ({
      ...prev,
      [sessionId]: !prev[sessionId],
    }));
  }, []);

  if (!modules.length) {
    return (
      <View style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.borderSubtle }}>
        <Text style={{ color: colors.textMuted }}>{emptyMessage}</Text>
      </View>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      {modules.map((module) => {
        const { week, sessions = [] } = module;
        const isExpandedWeek = expandedWeekId === week.id;

        return (
          <View key={week.id} style={{ borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: 12, overflow: 'hidden' }}>
            <TouchableOpacity
              onPress={() => toggleWeek(week.id)}
              style={{ padding: 16, backgroundColor: colors.surfaceAlt, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: colors.charcoal, fontWeight: '600' }}>
                  Week {week.week_number}
                  {week.title ? ` – ${week.title}` : ''}
                </Text>
                {week.notes ? <Text style={{ color: colors.textMuted }}>{week.notes}</Text> : null}
              </View>
              <Text style={{ color: colors.textMuted }}>{isExpandedWeek ? 'Hide' : 'View'}</Text>
            </TouchableOpacity>

            {isExpandedWeek ? (
              <View style={{ padding: 12, gap: 12 }}>
                {sessions.length ? (
                  sessions.map((sessionEntry) => {
                    const session = sessionEntry.session;
                    const chapter = sessionEntry.chapter;
                    const blocks = sessionEntry.blocks ?? [];
                    const sessionExpanded = expandedSessions[session.id] ?? false;
                    const sessionTitle = session.session_title ?? chapter.title ?? `Session ${session.sequence_in_week}`;

                    return (
                      <View key={session.id} style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.borderSubtle, overflow: 'hidden' }}>
                        <TouchableOpacity
                          onPress={() => toggleSession(session.id)}
                          style={{ padding: 12, backgroundColor: colors.surface }}
                        >
                          <View style={{ gap: 4 }}>
                            <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{sessionTitle}</Text>
                            {session.session_overview ? (
                              <Text style={{ color: colors.textMuted }}>{session.session_overview}</Text>
                            ) : null}
                            <Text style={{ color: colors.textSubtle, fontSize: 12 }}>
                              {chapter.title}
                              {chapter.description ? ` • ${chapter.description}` : ''}
                            </Text>
                          </View>
                        </TouchableOpacity>

                        {sessionExpanded ? (
                          <View style={{ padding: 12, gap: 8 }}>
                            {renderBlocks({
                              blocks,
                              colors,
                              weekId: week.id,
                              sessionId: session.id,
                              onResourcePress,
                            })}
                          </View>
                        ) : null}

                        {sessionExpanded && onSessionPress ? (
                          <TouchableOpacity
                            onPress={() => onSessionPress(session.id)}
                            style={{ padding: 12, borderTopWidth: 1, borderTopColor: colors.borderSubtle, backgroundColor: colors.surfaceAlt }}
                          >
                            <Text style={{ color: colors.primary, fontWeight: '600', textAlign: 'center' }}>Open full session</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    );
                  })
                ) : (
                  <Text style={{ color: colors.textMuted }}>No sessions scheduled for this week yet.</Text>
                )}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

interface RenderBlocksParams {
  blocks: SessionBlock[];
  colors: ReturnType<typeof useThemeTokens>['colors'];
  weekId: string;
  sessionId: string;
  onResourcePress?: WeekBrowserProps['onResourcePress'];
}

function renderBlocks({ blocks, colors, weekId, sessionId, onResourcePress }: RenderBlocksParams) {
  if (!blocks.length) {
    return <Text style={{ color: colors.textMuted }}>No blocks configured for this session.</Text>;
  }

  return blocks.map((block) => (
    <View key={block.id} style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.borderSubtle, gap: 8 }}>
      <View style={{ gap: 2 }}>
        <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{formatBlockTitle(block)}</Text>
        {block.heading ? <Text style={{ color: colors.textMuted }}>{block.heading}</Text> : null}
      </View>

      {block.resources?.length ? (
        <View style={{ gap: 8 }}>
          {block.resources.map((resource: SessionResource) => (
            <ResourceRow
              key={resource.id}
              resource={resource}
              colors={colors}
              onPress={onResourcePress ? () => onResourcePress({
                resourceId: resource.id,
                sessionId,
                weekId,
                blockId: block.id,
              }) : undefined}
            />
          ))}
        </View>
      ) : (
        <Text style={{ color: colors.textMuted }}>No resources linked to this block.</Text>
      )}
    </View>
  ));
}

function ResourceRow({
  resource,
  colors,
  onPress,
}: {
  resource: SessionResource;
  colors: ReturnType<typeof useThemeTokens>['colors'];
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity
      disabled={!onPress}
      onPress={onPress}
      style={{
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.borderSubtle,
        backgroundColor: colors.bg,
        opacity: onPress ? 1 : 0.65,
      }}
    >
      <View style={{ gap: 4 }}>
        <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{resource.title}</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>{resource.resource_type.toUpperCase()}</Text>
        {resource.description ? (
          <Text style={{ color: colors.textMuted }}>{resource.description}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

function formatBlockTitle(block: SessionBlock): string {
  if (block.heading) {
    return block.heading;
  }
  const normalizedType = block.block_type.replace(/_/g, ' ');
  return normalizedType.charAt(0).toUpperCase() + normalizedType.slice(1);
}
