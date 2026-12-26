import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResourceProgress } from '@/hooks/useResourceProgress';

import { useThemeTokens } from '@/contexts/ThemeContext';
import type { CourseWeekWithSessions, SessionResource } from '@/services/courses';
import type { SessionBlock } from '@/schemas/courses';

interface WeekBrowserProps {
  modules: CourseWeekWithSessions[];
  emptyMessage?: string;
  onSessionPress?: (sessionId: string) => void;
  onResourcePress?: (payload: WeekBrowserResourceSelection) => void;
  onQuizPress?: (weekId: string) => void;
  showWeekSwitcher?: boolean;
  showDeadlineBanner?: boolean;
  onResetDeadlinesPress?: () => void;
  /** When true, only the active week is rendered (Coursera-style single week view). */
  isolateActiveWeek?: boolean;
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
  onQuizPress,
  showWeekSwitcher = true,
  showDeadlineBanner = true,
  onResetDeadlinesPress,
  isolateActiveWeek = false,
}: WeekBrowserProps) {
  const { colors } = useThemeTokens();
  const [expandedWeekId, setExpandedWeekId] = useState<string | null>(() => modules[0]?.week.id ?? null);
  const [expandedSessions, setExpandedSessions] = useState<SessionExpansionState>({});
  const [hideDeadlineBanner, setHideDeadlineBanner] = useState(false);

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
    setExpandedWeekId((prev) => {
      if (isolateActiveWeek) {
        return weekId; // always select, never collapse in isolation mode
      }
      return prev === weekId ? null : weekId;
    });
  }, [isolateActiveWeek]);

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
      {showWeekSwitcher ? (
        <WeekSwitcher
          colors={colors}
          weeks={modules.map((m) => ({ id: m.week.id, number: m.week.week_number }))}
          activeWeekId={expandedWeekId}
          onChange={(id) => setExpandedWeekId(id)}
        />
      ) : null}

      {showDeadlineBanner && !hideDeadlineBanner ? (
        <View style={{ borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: 12, overflow: 'hidden' }}>
          <View style={{ padding: 12, backgroundColor: colors.surfaceAlt, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }}>
            <Text style={{ color: colors.textMuted }}>
              Don’t let the great things you learned fade away! Reset your deadlines and complete your assignments every week.
            </Text>
          </View>
          <TouchableOpacity
            onPress={onResetDeadlinesPress ?? (() => setHideDeadlineBanner(true))}
            style={{ padding: 12, alignItems: 'center', backgroundColor: colors.accent }}
          >
            <Text style={{ color: colors.bg, fontWeight: '700' }}>Reset My Deadlines</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {(isolateActiveWeek && expandedWeekId ? modules.filter((m) => m.week.id === expandedWeekId) : modules).map((module) => {
        const { week, sessions = [] } = module;
        const quiz = module.quiz_summary?.quiz;
        const isExpandedWeek = isolateActiveWeek ? true : expandedWeekId === week.id;

        return (
          <View key={week.id} style={{ borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: 12, overflow: 'hidden' }}>
            <TouchableOpacity
              onPress={() => (!isolateActiveWeek ? toggleWeek(week.id) : null)}
              activeOpacity={isolateActiveWeek ? 1 : 0.6}
              style={{ padding: 16, backgroundColor: colors.surfaceAlt, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: colors.charcoal, fontWeight: '600' }}>
                  Week {week.week_number}
                  {week.title ? ` – ${week.title}` : ''}
                </Text>
                {week.notes ? <Text style={{ color: colors.textMuted }}>{week.notes}</Text> : null}
              </View>
              {!isolateActiveWeek ? (
                <Text style={{ color: colors.textMuted }}>{isExpandedWeek ? 'Hide' : 'View'}</Text>
              ) : null}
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
                {quiz?.published && onQuizPress ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => onQuizPress(week.id)}
                    style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.borderSubtle }}
                  >
                    <Text style={{ color: colors.primary, fontWeight: '600' }}>Quiz: {quiz.title}</Text>
                  </TouchableOpacity>
                ) : null}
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
  const { icon, label } = useMemo(() => getResourceIconAndLabel(resource.resource_type), [resource.resource_type]);
  const duration = useMemo(() => formatResourceDuration(resource), [resource]);
  const downloadable = !!(resource.url || resource.storage_path);
  const { completed, toggle } = useResourceProgress(resource.id);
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <TouchableOpacity onPress={toggle} accessibilityRole="checkbox" accessibilityState={{ checked: completed }}>
          <Ionicons
            name={(completed ? 'checkmark-circle' : 'ellipse-outline') as any}
            size={22}
            color={completed ? colors.primary : colors.textSubtle}
          />
        </TouchableOpacity>
        <Ionicons name={icon as any} size={20} color={colors.textSubtle} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: completed ? colors.textSubtle : colors.charcoal, fontWeight: '600', textDecorationLine: completed ? 'line-through' : 'none' }}>
            {resource.title}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            {label}
            {duration ? ` • ${duration}` : ''}
          </Text>
          {resource.description ? (
            <Text style={{ color: colors.textMuted }}>{resource.description}</Text>
          ) : null}
        </View>
        {downloadable ? (
          <Ionicons name="cloud-download-outline" size={20} color={colors.textSubtle} />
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

// Helpers for Coursera-like affordances
function getResourceIconAndLabel(type: SessionResource['resource_type']): { icon: string; label: string } {
  switch (type) {
    case 'video':
      return { icon: 'play-circle-outline', label: 'Video' };
    case 'pdf':
      return { icon: 'document-outline', label: 'Reading' };
    case 'document':
      return { icon: 'document-text-outline', label: 'Reading' };
    case 'audio':
      return { icon: 'musical-notes-outline', label: 'Audio' };
    case 'image':
      return { icon: 'image-outline', label: 'Image' };
    case 'link':
      return { icon: 'link-outline', label: 'Link' };
    default:
      return { icon: 'ellipse-outline', label: 'Item' };
  }
}

function formatResourceDuration(resource: SessionResource): string | null {
  // Look for common metadata keys
  const m = resource.metadata ?? {};
  // support seconds or minutes in metadata
  const sec = typeof (m as any).duration_sec === 'number' ? (m as any).duration_sec
    : typeof (m as any).seconds === 'number' ? (m as any).seconds
    : null;
  const min = typeof (m as any).duration_min === 'number' ? (m as any).duration_min
    : typeof (m as any).estimated_minutes === 'number' ? (m as any).estimated_minutes
    : (sec != null ? Math.max(1, Math.round(sec / 60)) : null);
  return typeof min === 'number' ? `${min} min` : null;
}

function WeekSwitcher({
  colors,
  weeks,
  activeWeekId,
  onChange,
}: {
  colors: ReturnType<typeof useThemeTokens>['colors'];
  weeks: { id: string; number: number }[];
  activeWeekId: string | null;
  onChange: (id: string) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }} contentContainerStyle={{ gap: 8 }}>
      {weeks.map((w) => {
        const active = w.id === activeWeekId;
        return (
          <TouchableOpacity
            key={w.id}
            onPress={() => onChange(w.id)}
            style={{
              paddingVertical: 6,
              paddingHorizontal: 12,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: active ? colors.primary : colors.borderSubtle,
              backgroundColor: active ? colors.primary : colors.surface,
            }}
          >
            <Text style={{ color: active ? colors.bg : colors.textSubtle, fontWeight: '700' }}>{w.number}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
