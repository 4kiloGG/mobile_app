import React from 'react';
import { View, Pressable } from 'react-native';
import { Typography } from '@/components/primitives/Typography';

interface Props {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
  className?: string;
}

export const SectionHeader: React.FC<Props> = ({ title, actionLabel, onActionPress, className }) => {
  return (
    <View className={['flex-row items-center justify-between mb-3', className].filter(Boolean).join(' ')}>
  <Typography variant="headingSm" className="font-inter-semibold">{title}</Typography>
      {actionLabel && onActionPress && (
        <Pressable accessibilityRole="button" onPress={onActionPress}>
          <Typography className="text-primary-600 font-inter-semibold">{actionLabel}</Typography>
        </Pressable>
      )}
    </View>
  );
};

export default SectionHeader;
