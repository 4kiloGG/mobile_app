import React from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import Skeleton from '@/components/primitives/Skeleton';
import AnnouncementMiniCard from './AnnouncementMiniCard';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { AnnouncementSummary } from '@/services/announcements/announcements';

interface RecentAnnouncementsProps {
  announcements: AnnouncementSummary[];
  loading: boolean;
  onAnnouncementPress: (id: string) => void;
  onViewAllPress: () => void;
}

export const RecentAnnouncements: React.FC<RecentAnnouncementsProps> = ({
  announcements,
  loading,
  onAnnouncementPress,
  onViewAllPress
}) => {
  const { colors } = useThemeTokens();

  if (announcements.length === 0 && !loading) {
    return null;
  }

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
          backgroundColor: colors.accentBlue + '20',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12,
        }}>
          <Typography style={{ fontSize: 16 }}>📰</Typography>
        </View>
        <Typography 
          variant="headingSm" 
          style={{ 
            color: colors.charcoal,
            fontFamily: 'Inter_700Bold',
            flex: 1,
          }}
        >
          Recent Updates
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
            See all
          </Typography>
        </Pressable>
      </View>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false} 
        contentContainerStyle={{ paddingHorizontal: 20 }}
      >
        {loading && announcements.length === 0 ? 
          [0,1,2].map(i => (
            <AnnouncementMiniCard
              key={i}
              title=""
              image_url=""
              loading={true}
            />
          )) :
          announcements.map((announcement, idx) => (
            <AnnouncementMiniCard
              key={announcement.id}
              title={announcement.title}
              image_url={announcement.image_url}
              image_path={announcement.image_path}
              image_alt={announcement.image_alt || undefined}
              tags={announcement.tags}
              gradient={announcement.image_url || announcement.image_path ? undefined : 
                idx % 4 === 0 ? 'cardBlue' :
                idx % 4 === 1 ? 'cardGreen' :
                idx % 4 === 2 ? 'cardYellow' : 'cardPurple'
              }
              onPress={() => onAnnouncementPress(announcement.id)}
            />
          ))
        }
        
        {/* View All Card */}
        {announcements.length > 0 && (
          <Pressable
            onPress={onViewAllPress}
            style={{
              width: 120,
              height: 140,
              backgroundColor: colors.surfaceElevated,
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 2,
              borderColor: colors.primary + '40',
              borderStyle: 'dashed',
              marginLeft: 8,
            }}
          >
            <View style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 8,
            }}>
              <Typography style={{ 
                fontSize: 18,
                color: colors.surface,
              }}>
                →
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
              View All
            </Typography>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
};

export default RecentAnnouncements;