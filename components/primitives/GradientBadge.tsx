import React from 'react';
import { View, ViewProps } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Typography } from '@/components/primitives/Typography';
import { gradients } from '@/theme/gradients';

interface Props extends ViewProps {
  text: string;
  gradient?: 'cardBlue' | 'cardGreen' | 'cardYellow' | 'cardPurple';
  rounded?: boolean;
}

export const GradientBadge: React.FC<Props> = ({ text, gradient = 'cardBlue', rounded = true, style, ...rest }) => {
  const gs = gradients[gradient] || gradients.cardBlue;
  return (
    <View style={style} {...rest}>
      <LinearGradient colors={gs as any} start={{ x:0, y:0 }} end={{ x:1, y:1 }} style={{ paddingHorizontal:12, paddingVertical:6, borderRadius: rounded ? 999 : 12 }}>
        <Typography variant="bodyXs" className="text-white font-inter-semibold">{text}</Typography>
      </LinearGradient>
    </View>
  );
};

export default GradientBadge;
