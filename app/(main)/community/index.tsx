import React from 'react';
import { ScrollView } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';

export default function CommunityScreen() {
  const { colors } = useThemeTokens();
  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>      
      <Typography variant="headingLg" className="mb-4">Community</Typography>
      <Card className="mb-3"><Typography>Blog & forum coming soon.</Typography></Card>
    </ScrollView>
  );
}
