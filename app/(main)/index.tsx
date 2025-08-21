import React, { useEffect, useState, useCallback } from 'react';
import { ScrollView, RefreshControl, View } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Typography } from '../../components/primitives/Typography';
import Card from '../../components/primitives/Card';
import Button from '../../components/primitives/Button';
import { listAnnouncements, AnnouncementSummary } from '../../services/announcements';
import { listUpcomingEvents, EventSummary } from '../../services/events';
import Skeleton from '../../components/primitives/Skeleton';

export default function HomeDashboard() {
  const { user, signOut } = useAuth();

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

  return (
  <ScrollView className="flex-1 px-5 pt-6" contentContainerStyle={{ paddingBottom: 56 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>      
      <Typography variant="headingLg" className="mb-4">Hi{user ? `, ${user.id}` : ''} 👋</Typography>
      <Card className="mb-4" padded>
          <Typography variant="body" className="font-inter-semibold text-base mb-2">Quick Actions</Typography>
        <View className="flex-row flex-wrap -m-1">
            <Button title="Announcements" className="m-1 flex-1 py-3" onPress={() => {}} />
            <Button title="Events" className="m-1 flex-1 py-3" onPress={() => {}} />
            <Button title="Profile" className="m-1 flex-1 py-3" onPress={() => {}} />
            <Button title="Logout" variant="outline" className="m-1 flex-1 py-3" onPress={() => signOut()} />
        </View>
      </Card>
      <Card className="mb-4" padded>
        <Typography variant="body" className="font-inter-semibold text-base mb-2">Announcements</Typography>
        {loading && announcements.length === 0 && (
          <View>
            {[0,1,2].map(i => <Skeleton key={i} height={16} className="mb-2" />)}
          </View>
        )}
        {!loading && announcements.length === 0 && <Typography className="text-charcoal/70">No announcements yet.</Typography>}
        {announcements.map(a => (
          <View key={a.id} className="mb-2">
            <Typography className="font-inter-semibold">{a.title}</Typography>
          </View>
        ))}
      </Card>
      <Card className="mb-4" padded>
        <Typography variant="body" className="font-inter-semibold text-base mb-2">Upcoming Events</Typography>
        {loading && events.length === 0 && (
          <View>
            {[0,1,2].map(i => <Skeleton key={i} height={16} className="mb-2" />)}
          </View>
        )}
        {!loading && events.length === 0 && <Typography className="text-charcoal/70">No upcoming events.</Typography>}
        {events.map(ev => (
            <View key={ev.id} className="mb-2">
              <Typography className="font-inter-semibold">{ev.title}</Typography>
            </View>
        ))}
      </Card>
      <Card>
          <Typography variant="body" className="font-inter-semibold text-base mb-2">Daily Bible</Typography>
        <Typography className="text-charcoal/70">Feature coming soon.</Typography>
      </Card>
    </ScrollView>
  );
}
