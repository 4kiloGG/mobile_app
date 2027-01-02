import React, { useEffect, useRef } from 'react';
import { ScrollView, RefreshControl, View, Animated, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { useHomeData } from '@/hooks/useHomeData';
import { errorMessage } from '@/utils/error-message';
import { LoadError } from '@/components/composite/LoadError';
import WelcomeHero from '@/components/composite/home/WelcomeHero';
import AttendanceProgressCard from '@/components/composite/home/AttendanceProgressCard';
import FeaturedAnnouncement from '@/components/composite/home/FeaturedAnnouncement';
import RecentAnnouncements from '@/components/composite/home/RecentAnnouncements';
import UpcomingEvents from '@/components/composite/home/UpcomingEvents';
import { UpdateNotice } from '@/components/composite/home/UpdateNotice';
import DailyInspiration from '@/components/composite/home/DailyInspiration';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';

export default function HomeDashboard() {
  const { colors } = useThemeTokens();
  const router = useRouter();

  const { announcements, events, attendance, firstName, refreshing, refresh } = useHomeData();

  // Animation values
  const heroAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entrance animation choreography
    Animated.stagger(200, [
      Animated.timing(heroAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(contentAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, [heroAnim, progressAnim, contentAnim]);

  const [hero, ...secondaryAnnouncements] = announcements.items;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      
      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={{ paddingBottom: 100 }} 
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      > 
        {/* Welcome Hero Section */}
        <WelcomeHero
          userName={firstName ?? 'Student'}
          attendance={attendance.data ?? null}
          animationValue={heroAnim}
        />

        <UpdateNotice />

        {/* Quick Actions */}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 10,
            paddingHorizontal: 20,
            marginBottom: 20,
          }}
        >
          {([
            { label: 'Courses', a11y: 'Open my courses', icon: 'book-outline', route: '/(main)/hub/my-courses' },
            { label: 'Updates', a11y: 'Open announcements', icon: 'megaphone-outline', route: '/(main)/announcements' },
            { label: 'Alerts', a11y: 'Open notifications', icon: 'notifications-outline', route: '/(main)/notifications' },
            { label: 'Scorecard', a11y: 'Open attendance scorecard', icon: 'stats-chart-outline', route: '/(main)/hub/scorecard' },
          ] as const).map(action => (
            <Pressable
              cssInterop={false}
              key={action.label}
              accessibilityRole="button"
              accessibilityLabel={action.a11y}
              onPress={() => router.push(action.route as any)}
              style={({ pressed }) => ({
                flexGrow: 1,
                flexBasis: '44%',
                minHeight: 48,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.borderSubtle,
                backgroundColor: pressed ? colors.surfaceHover : colors.surfaceElevated,
              })}
            >
              <Ionicons name={action.icon} size={20} color={colors.primary} />
              <Typography
                variant="bodySm"
                numberOfLines={1}
                style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}
              >
                {action.label}
              </Typography>
            </Pressable>
          ))}
        </View>

        {attendance.data ? (
          <AttendanceProgressCard runs={attendance.data.runs} animationValue={progressAnim} />
        ) : attendance.error ? (
          <LoadError
            message={errorMessage(attendance.error, 'Failed to load your attendance.')}
            onRetry={() => attendance.refetch()}
          />
        ) : null}

        {/* Content Sections */}
        <Animated.View
          style={{
            opacity: contentAnim,
            transform: [{
              translateY: contentAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [30, 0],
              })
            }]
          }}
        >
          {announcements.error && !hero ? (
            <LoadError message={announcements.error.message} onRetry={announcements.refresh} />
          ) : (
            <>
              <FeaturedAnnouncement
                announcement={hero}
                loading={announcements.loading}
                onPress={(id) => router.push({ pathname: '/announcements/[id]', params: { id } } as any)}
              />

              <RecentAnnouncements
                announcements={secondaryAnnouncements.slice(0, 9)}
                loading={announcements.loading}
                onAnnouncementPress={(id) => router.push({ pathname: '/announcements/[id]', params: { id } } as any)}
                onViewAllPress={() => router.push('/announcements' as any)}
              />
            </>
          )}

          {events.error && !events.data ? (
            <LoadError message={errorMessage(events.error, 'Failed to load events.')} onRetry={() => events.refetch()} />
          ) : (
            <UpcomingEvents
              events={events.data ?? []}
              loading={events.isLoading}
              onEventPress={(id) => router.push({ pathname: '/events/[id]', params: { id } } as any)}
              onViewAllPress={() => router.push('/events' as any)}
            />
          )}

          <DailyInspiration />
        </Animated.View>
      </ScrollView>
    </View>
  );
}
