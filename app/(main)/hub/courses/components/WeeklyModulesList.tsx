import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

import Card from '@/components/primitives/Card';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { CourseCurriculumResponse } from '@/services/courses';

type WeeklyModule = CourseCurriculumResponse['weeks'][number];

interface WeeklyModulesListProps {
  modules: WeeklyModule[];
  onSessionPress?: (sessionId: string) => void;
  emptyMessage?: string;
}

export default function WeeklyModulesList({ modules, onSessionPress, emptyMessage }: WeeklyModulesListProps) {
  const { colors } = useThemeTokens();

  if (!modules.length) {
    return (
      <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
        <Text style={{ color: colors.textMuted }}>{emptyMessage ?? 'Weekly modules are not available yet.'}</Text>
      </Card>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      {modules.map(({ week, sessions }) => (
        <Card key={week.id} padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
          <Text style={{ color: colors.charcoal, fontWeight: '600', marginBottom: 4 }}>
            Week {week.week_number}
            {week.title ? ` – ${week.title}` : ''}
          </Text>
          {week.notes ? <Text style={{ color: colors.textMuted, marginBottom: 8 }}>{week.notes}</Text> : null}

          {sessions.length ? (
            sessions.map(({ session, chapter }) => {
              const sessionTitle = session.session_title ?? chapter.title;
              const description = session.session_overview ?? null;
              const handlePress = () => {
                if (onSessionPress) {
                  onSessionPress(session.id);
                }
              };

              return (
                <TouchableOpacity key={session.id} onPress={handlePress} disabled={!onSessionPress}>
                  <View style={{ paddingVertical: 8 }}>
                    <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{sessionTitle}</Text>
                    {description ? (
                      <Text style={{ color: colors.textMuted, marginTop: 2 }}>{description}</Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })
          ) : (
            <Text style={{ color: colors.textMuted }}>No sessions scheduled yet.</Text>
          )}
        </Card>
      ))}
    </View>
  );
}
