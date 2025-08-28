import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { Link } from 'expo-router';

export default function CommunityScreen() {
  const { colors } = useThemeTokens();
  return (
    <View style={{ flex:1, backgroundColor: colors.bg, paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>      
      <Typography variant="headingLg" className="mb-4">Community</Typography>
      <Card className="mb-3">
        <Typography className="mb-2">Explore knowledge and discussions.</Typography>
        <View className="flex-row gap-3">
          <Link href="/(main)/community/blog/index" asChild>
            <TouchableOpacity className="flex-1 bg-primary/10 rounded-lg p-3" activeOpacity={0.75}>
              <Typography className="font-semibold mb-1">Blog</Typography>
              <Typography variant="bodySmMuted" className="text-muted-foreground">Articles & insights</Typography>
            </TouchableOpacity>
          </Link>
          <Link href="/(main)/community/forum/index" asChild>
            <TouchableOpacity className="flex-1 bg-primary/10 rounded-lg p-3" activeOpacity={0.75}>
              <Typography className="font-semibold mb-1">Forum</Typography>
              <Typography variant="bodySmMuted" className="text-muted-foreground">Discussions & help</Typography>
            </TouchableOpacity>
          </Link>
        </View>
      </Card>
    </View>
  );
}
