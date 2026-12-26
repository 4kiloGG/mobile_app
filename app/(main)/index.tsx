import React, { useEffect, useRef } from 'react';
import { ScrollView, RefreshControl, View, Animated, StatusBar } from 'react-native';
import { useHomeData } from '@/hooks/useHomeData';
import { errorMessage } from '@/utils/error-message';
import { LoadError } from '@/components/composite/LoadError';
import WelcomeHero from '@/components/composite/home/WelcomeHero';
import AttendanceProgressCard from '@/components/composite/home/AttendanceProgressCard';
import FeaturedAnnouncement from '@/components/composite/home/FeaturedAnnouncement';
import RecentAnnouncements from '@/components/composite/home/RecentAnnouncements';
import TodaysEvents from '@/components/composite/home/TodaysEvents';
import DailyInspiration from '@/components/composite/home/DailyInspiration';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';

export default function HomeDashboard() {
  const { colors, mode } = useThemeTokens();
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
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} />
      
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
            <TodaysEvents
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
