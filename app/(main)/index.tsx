import React, { useEffect, useState, useCallback } from 'react';
import { ScrollView, RefreshControl, View, Pressable, ImageBackground } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { listAnnouncements, AnnouncementSummary } from '@/services/announcements/announcements';
import { listUpcomingEvents, EventSummary } from '@/services/events/events';
import Skeleton from '@/components/primitives/Skeleton';
import SectionHeader from '@/components/composite/home/SectionHeader';
import AnnouncementMiniCard from '@/components/composite/home/AnnouncementMiniCard';
import EventPill from '@/components/composite/home/EventPill';
import GradientCard from '@/components/primitives/GradientCard';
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
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [a, e] = await Promise.all([
        listAnnouncements({ limit: 3 }),
        listUpcomingEvents({ limit: 3 })
      ]);
      setAnnouncements(a.items);
      setEvents(e.items || (Array.isArray(e) ? e : []));
    } catch (err) {
      // swallow for now
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  const onRefresh = useCallback(() => { setRefreshing(true); load(); }, [load]);

  const hero = announcements[0];
  const secondaryAnnouncements = announcements.slice(1);

  return (
  <ScrollView style={{ flex:1 }} contentContainerStyle={{ paddingBottom: 72, backgroundColor: colors.bg }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}> 
      <View className="pt-10 px-5 mb-6">
        <Typography variant="headingLg" className="font-inter-semibold mb-1">Hi {user ? user.id : 'there'} 👋</Typography>
  <Typography variant="bodySmMuted">Here's what's happening today</Typography>
      </View>
      {/* Hero Announcement */}
      <View className="mb-8 px-5">
        {loading && !hero && <Skeleton height={220} className="rounded-3xl" />}
        {hero && (
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/announcements/[id]', params: { id: hero.id } } as any)} className="rounded-3xl overflow-hidden border border-lemongrass/30 shadow-xl shadow-forest/10">
            <ImageBackground source={{ uri: hero.image_url || hero.image_path || undefined }} style={{ width: '100%', aspectRatio: 16/10, justifyContent: 'flex-end' }} resizeMode="cover">
              <View style={{ backgroundColor: 'rgba(0,0,0,0.35)', padding: 18 }}>
                <Typography variant="headingSm" className="text-white font-inter-semibold" numberOfLines={2}>{hero.title}</Typography>
                <Typography variant="bodyXs" className="text-white/80 mt-2">Tap to read more</Typography>
              </View>
            </ImageBackground>
          </Pressable>
        )}
  {!loading && !hero && <Card><Typography>No announcements yet.</Typography></Card>}
      </View>
      {/* Announcements scroller */}
      <View className="mb-10">
        <View className="px-5">
          <SectionHeader title="Latest Announcements" actionLabel="See all" onActionPress={() => router.push('/announcements' as any)} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
          {loading && secondaryAnnouncements.length === 0 && !hero && [0,1,2].map(i => <Skeleton key={i} width={180} height={160} className="mr-4 rounded-2xl" />)}
          {secondaryAnnouncements.map((a, idx) => (
            <AnnouncementMiniCard
              key={a.id}
              title={a.title}
              image_url={a.image_url}
              image_path={a.image_path}
              image_alt={a.image_alt || undefined}
              tags={a.tags}
              gradient={a.image_url || a.image_path ? undefined : (idx % 2 === 0 ? 'cardGreen' : 'cardBlue')}
              onPress={() => router.push({ pathname: '/announcements/[id]', params: { id: a.id } } as any)}
            />
          ))}
        </ScrollView>
      </View>
      {/* Upcoming Events */}
      <View className="mb-10">
        <View className="px-5">
          <SectionHeader title="Today's Events" actionLabel="View all" onActionPress={() => router.push('/events' as any)} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 4 }}>
          {loading && events.length === 0 && [0,1,2].map(i => <Skeleton key={i} width={150} height={72} className="mr-4 rounded-full" />)}
          {!loading && events.length === 0 && <Card className="px-4 py-3 mr-4"><Typography variant="bodySmMuted">No events</Typography></Card>}
          {events.map((ev, idx) => (
            <EventPill
              key={ev.id}
              title={ev.title}
              starts_at={ev.starts_at}
              accent={(['yellow','purple','green','blue'] as const)[idx % 4]}
              onPress={() => router.push({ pathname: '/events/[id]', params: { id: ev.id } } as any)}
            />
          ))}
        </ScrollView>
      </View>
      {/* Daily Bible Placeholder */}
      <View className="px-5 mb-12">
        <GradientCard gradient={mode === 'dark' ? 'cardPurple' : 'cardGreen'}>
          <SectionHeader title="Daily Bible" />
          <Typography variant="bodySm" className="mb-3">Daily verse feature coming soon. Stay tuned for inspirational scripture each morning.</Typography>
          <View className="flex-row gap-3">
            <View className="flex-1 h-3 bg-white/40 rounded-full" />
            <View className="flex-1 h-3 bg-white/25 rounded-full" />
          </View>
        </GradientCard>
      </View>
    </ScrollView>
  );
}
