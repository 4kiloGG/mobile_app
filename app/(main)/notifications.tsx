import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Typography } from '@/components/primitives/Typography';
import { NotificationList } from '@/components/composite/NotificationList';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { spacing } from '@/theme/spacing';

export default function NotificationsScreen() {
  const { colors } = useThemeTokens();
  const insets = useSafeAreaInsets();

  return (
    <View 
      style={[
        styles.container, 
        { 
          backgroundColor: colors.bg,
          paddingTop: insets.top + spacing[4],
        }
      ]}
    >
      <NotificationList 
        showHeader={true}
        refreshEnabled={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});