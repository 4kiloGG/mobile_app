import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

import Card from '@/components/primitives/Card';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { CourseResourceItem } from '@/contexts/CourseContext';

interface ResourceListProps {
  resources: CourseResourceItem[];
  onResourcePress?: (resource: CourseResourceItem) => void;
  emptyMessage?: string;
  title?: string;
}

export default function ResourceList({ resources, onResourcePress, emptyMessage, title }: ResourceListProps) {
  const { colors } = useThemeTokens();

  const headerTitle = title ?? 'Resources';

  if (!resources.length) {
    return (
      <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
        <Text style={{ color: colors.charcoal, fontWeight: '600', marginBottom: 4 }}>{headerTitle}</Text>
        <Text style={{ color: colors.textMuted }}>{emptyMessage ?? 'No resources available yet.'}</Text>
      </Card>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      <Text style={{ fontSize: 16, fontWeight: '600', color: colors.charcoal }}>{headerTitle}</Text>
      {resources.map((resource) => {
        const handlePress = () => {
          if (onResourcePress) {
            onResourcePress(resource);
          }
        };

        const description = resource.description ?? resource.chapter.description ?? null;

        return (
          <TouchableOpacity key={resource.id} onPress={handlePress} disabled={!onResourcePress}>
            <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
              <View style={{ gap: 4 }}>
                <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{resource.title}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  Week {resource.week.week_number} • Session {resource.session.sequence_in_week} ({resource.resourceType})
                </Text>
                {description ? <Text style={{ color: colors.textMuted }}>{description}</Text> : null}
              </View>
            </Card>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
