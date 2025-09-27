import React, { useEffect, useState, useCallback, useRef } from 'react';
import { ScrollView, RefreshControl, View, Pressable, ImageBackground, Animated, StatusBar } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { listAnnouncements, AnnouncementSummary } from '@/services/announcements/announcements';
import { listUpcomingEvents, EventSummary } from '@/services/events/events';
import WelcomeHero from '@/components/composite/home/WelcomeHero';
import ProgressStreakCard from '@/components/composite/home/ProgressStreakCard';
import FeaturedAnnouncement from '@/components/composite/home/FeaturedAnnouncement';
import RecentAnnouncements from '@/components/composite/home/RecentAnnouncements';
import TodaysEvents from '@/components/composite/home/TodaysEvents';
import DailyInspiration from '@/components/composite/home/DailyInspiration';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';

export default function HomeDashboard() {
  const { user } = useAuth();
  const { colors, mode } = useThemeTokens();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [announcements, setAnnouncements] = useState<AnnouncementSummary[]>([]);
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  
  // Animation values
  const heroAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
    const load = useCallback(async () => {
    if (!refreshing) {
      setLoading(true);
    }
    try {
      const [announcementsRes, eventsRes] = await Promise.all([
        listAnnouncements({ limit: 10 }),
        listUpcomingEvents({ days: 30, limit: 10 })
      ]);
      setAnnouncements(announcementsRes.items);
      setEvents(eventsRes.items);
    } catch (e) {
      console.warn('Failed to load home data', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshing]);
  useEffect(() => { 
    load(); 
    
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
  }, [load]);
  
  const onRefresh = useCallback(() => { 
    setRefreshing(true);
    setLoading(true); // Show skeleton loading during refresh
    load(); 
  }, [load]);

  const hero = announcements[0];
  const secondaryAnnouncements = announcements.slice(1);

  // Mock gamification data (will be replaced with real data from backend)
  const mockUserData = {
    name: user?.id || 'Student', // Using user.id since first_name doesn't exist
    streakDays: 7,
    totalPoints: 1250,
    weeklyGoal: 7,
    completedDays: 5,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} />
      
      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={{ paddingBottom: 100 }} 
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      > 
        {/* Welcome Hero Section */}
        <WelcomeHero
          userName={mockUserData.name}
          streakDays={mockUserData.streakDays}
          totalPoints={mockUserData.totalPoints}
          animationValue={heroAnim}
        />

        {/* Progress Streak Card */}
        <ProgressStreakCard
          currentStreak={mockUserData.streakDays}
          weeklyGoal={mockUserData.weeklyGoal}
          completedDays={mockUserData.completedDays}
          animationValue={progressAnim}
        />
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
          <FeaturedAnnouncement
            announcement={hero}
            loading={loading}
            onPress={(id) => router.push({ pathname: '/announcements/[id]', params: { id } } as any)}
          />

          <RecentAnnouncements
            announcements={secondaryAnnouncements}
            loading={loading}
            onAnnouncementPress={(id) => router.push({ pathname: '/announcements/[id]', params: { id } } as any)}
            onViewAllPress={() => router.push('/announcements' as any)}
          />

          <TodaysEvents
            events={events}
            loading={loading}
            onEventPress={(id) => router.push({ pathname: '/events/[id]', params: { id } } as any)}
            onViewAllPress={() => router.push('/events' as any)}
          />

          <DailyInspiration />
        </Animated.View>
      </ScrollView>
    </View>
  );
}
