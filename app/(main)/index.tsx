import React from 'react';
import { ScrollView, RefreshControl, View } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Typography } from '../../components/primitives/Typography';
import Card from '../../components/primitives/Card';
import Button from '../../components/primitives/Button';

export default function HomeDashboard() {
  const { user, signOut } = useAuth();

  const announcements: any[] = [];
  const upcomingEvents: any[] = [];

  return (
    <ScrollView className="flex-1 px-5 pt-6" contentContainerStyle={{ paddingBottom: 56 }} refreshControl={<RefreshControl refreshing={false} onRefresh={() => {}} />}>      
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
      <Card className="mb-4">
          <Typography variant="body" className="font-inter-semibold text-base mb-2">Announcements</Typography>
        {announcements.length === 0 && <Typography className="text-charcoal/70">No announcements yet.</Typography>}
      </Card>
      <Card className="mb-4">
          <Typography variant="body" className="font-inter-semibold text-base mb-2">Upcoming Events</Typography>
        {upcomingEvents.length === 0 && <Typography className="text-charcoal/70">No upcoming events.</Typography>}
      </Card>
      <Card>
          <Typography variant="body" className="font-inter-semibold text-base mb-2">Daily Bible</Typography>
        <Typography className="text-charcoal/70">Feature coming soon.</Typography>
      </Card>
    </ScrollView>
  );
}
