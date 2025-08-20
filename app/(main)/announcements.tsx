import React from 'react';
import { ScrollView, RefreshControl } from 'react-native';
import { Typography } from '../../components/primitives/Typography';
import Card from '../../components/primitives/Card';

export default function AnnouncementsScreen() {
  // TODO: wire announcements service
  return (
    <ScrollView className="flex-1 px-5 pt-6" refreshControl={<RefreshControl refreshing={false} onRefresh={() => {}} />}>      
      <Typography variant="headingLg" className="mb-4">Announcements</Typography>
      <Card className="mb-3"><Typography>No announcements yet.</Typography></Card>
    </ScrollView>
  );
}
