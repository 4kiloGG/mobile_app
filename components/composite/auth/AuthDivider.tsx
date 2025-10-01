import React from 'react';
import { View, Animated } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface AuthDividerProps {
  text: string;
  animationValue: Animated.Value;
}

export const AuthDivider: React.FC<AuthDividerProps> = ({
  text,
  animationValue,
}) => {
  const { colors } = useThemeTokens();

  return (
    <Animated.View 
      style={{ 
        flexDirection: 'row', 
        alignItems: 'center', 
        marginBottom: 32,
        opacity: animationValue,
      }}
    >
      <View style={{ 
        flex: 1, 
        height: 1, 
        backgroundColor: colors.borderSubtle,
        opacity: 0.6,
      }} />
      <View style={{
        paddingHorizontal: 16,
        paddingVertical: 4,
        backgroundColor: colors.surfaceAlt,
        borderRadius: 12,
        marginHorizontal: 8,
      }}>
        <Typography 
          variant="bodySmMuted" 
          style={{ 
            color: colors.textMuted,
            fontSize: 12,
            fontFamily: 'Inter_500Medium',
          }}
        >
          {text}
        </Typography>
      </View>
      <View style={{ 
        flex: 1, 
        height: 1, 
        backgroundColor: colors.borderSubtle,
        opacity: 0.6,
      }} />
    </Animated.View>
  );
};