import React from 'react';
import { ScrollView } from 'react-native';
import { Typography } from '../../components/primitives/Typography';
import Card from '../../components/primitives/Card';

export default function CommunityScreen() {
  return (
    <ScrollView className="flex-1 px-5 pt-6">      
      <Typography variant="headingLg" className="mb-4">Community</Typography>
      <Card className="mb-3"><Typography>Blog & forum coming soon.</Typography></Card>
    </ScrollView>
  );
}
