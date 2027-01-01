import React from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import Skeleton from '@/components/primitives/Skeleton';
import EventPill from './EventPill';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { EventSummary } from '@/services/events/events';

interface UpcomingEventsProps {
  events: EventSummary[];
  loading: boolean;
  onEventPress: (id: string) => void;
  onViewAllPress: () => void;
}

export const UpcomingEvents: React.FC<UpcomingEventsProps> = ({
  events,
  loading,
  onEventPress,
  onViewAllPress
}) => {
  const { colors } = useThemeTokens();

  return (
    <View style={{ marginBottom: 32 }}>
      <View style={{ 
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
      }}>
        <View style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: colors.accentGreen + '20',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12,
        }}>
          <Typography style={{ fontSize: 16 }}>📅</Typography>
        </View>
        <Typography 
          variant="headingSm" 
          style={{ 
            color: colors.charcoal,
            fontFamily: 'Inter_700Bold',
            flex: 1,
          }}
        >
          Upcoming Events
        </Typography>
        <Pressable 
          onPress={onViewAllPress}
          style={{
            backgroundColor: colors.primary,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 18,
            shadowColor: colors.shadowTint,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
          }}
        >
          <Typography 
            variant="bodyXs" 
            style={{ 
              color: colors.surface,
              fontFamily: 'Inter_600SemiBold',
              fontSize: 12,
            }}
          >
            View all
          </Typography>
        </Pressable>
      </View>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false} 
        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 4 }}
      >
        {loading && events.length === 0 ? 
          [0,1,2].map(i => (
            <EventPill
              key={i}
              title=""
              starts_at=""
              loading={true}
            />
          )) :
          events.length === 0 ? (
            <View style={{
              backgroundColor: colors.surfaceElevated,
              borderRadius: 20,
              paddingHorizontal: 24,
              paddingVertical: 20,
              alignItems: 'center',
              borderWidth: 2,
              borderColor: colors.primary + '40',
              borderStyle: 'dashed',
              marginRight: 16,
            }}>
              <View style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.primary + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 8,
              }}>
                <Typography style={{ fontSize: 16 }}>📅</Typography>
              </View>
              <Typography 
                variant="bodySmMuted" 
                style={{ 
                  color: colors.textMuted,
                  textAlign: 'center',
                  fontFamily: 'Inter_500Medium',
                }}
              >
                No upcoming events
              </Typography>
            </View>
          ) :
          events.map((event, idx) => (
            <EventPill
              key={event.id}
              title={event.title}
              starts_at={event.starts_at}
              accent={(['yellow','purple','green','blue'] as const)[idx % 4]}
              onPress={() => onEventPress(event.id)}
            />
          ))
        }
        
        {/* View All Events */}
        {events.length > 0 && (
          <Pressable
            onPress={onViewAllPress}
            style={{
              backgroundColor: colors.surfaceElevated,
              borderRadius: 20,
              paddingHorizontal: 20,
              paddingVertical: 16,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 2,
              borderColor: colors.primary + '40',
              borderStyle: 'dashed',
              minWidth: 100,
            }}
          >
            <View style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 6,
            }}>
              <Typography style={{ 
                fontSize: 14,
                color: colors.surface,
              }}>
                +
              </Typography>
            </View>
            <Typography 
              variant="bodyXs" 
              style={{ 
                color: colors.primary,
                textAlign: 'center',
                fontFamily: 'Inter_600SemiBold',
              }}
            >
              More
            </Typography>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
};

export default UpcomingEvents;
