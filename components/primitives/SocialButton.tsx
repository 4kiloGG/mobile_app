import React from 'react';
import { Pressable, Text } from 'react-native';
import clsx from 'clsx';

interface SocialButtonProps {
  provider: 'google' | 'facebook';
  onPress?: () => void;
}

const labelMap = { google: 'Google', facebook: 'Facebook' } as const;

export const SocialButton: React.FC<SocialButtonProps> = ({ provider, onPress }) => {
  return (
    <Pressable
      className={clsx('flex-1 btn-outline')}
      onPress={onPress}
      accessibilityLabel={`Continue with ${labelMap[provider]}`}
    >
      <Text className="text-forest font-inter-medium text-sm">{labelMap[provider]}</Text>
    </Pressable>
  );
};

export default SocialButton;
