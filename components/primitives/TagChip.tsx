import React from 'react';
import { View, Text, ViewProps } from 'react-native';
import clsx from 'clsx';

interface TagChipProps extends ViewProps {
  label: string;
}

// Simple pill-style tag chip; kept primitive-level (styling only)
export const TagChip: React.FC<TagChipProps> = ({ label, className, ...rest }) => {
  return (
    <View accessibilityRole="text" className={clsx('px-2 py-1 rounded-full bg-gray-200 mr-2 mb-2', className)} {...rest}>
      <Text className="text-xs font-medium text-gray-700">{label}</Text>
    </View>
  );
};

export default TagChip;
