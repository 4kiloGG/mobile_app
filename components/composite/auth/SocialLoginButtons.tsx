import React from 'react';
import { View, Pressable, Animated } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface SocialLoginButtonsProps {
  onGooglePress?: () => void;
  onFacebookPress?: () => void;
  animationValue: Animated.Value;
}

export const SocialLoginButtons: React.FC<SocialLoginButtonsProps> = ({
  onGooglePress,
  onFacebookPress,
  animationValue,
}) => {
  const { colors } = useThemeTokens();

  const getButtonStyle = (pressed: boolean) => ({
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: pressed ? colors.primary + '30' : colors.borderSubtle,
    backgroundColor: pressed ? colors.surfaceHover : colors.surface,
    shadowColor: colors.shadowTint,
    shadowOffset: { width: 0, height: pressed ? 1 : 4 },
    shadowOpacity: pressed ? 0.04 : 0.12,
    shadowRadius: pressed ? 6 : 16,
    elevation: pressed ? 2 : 6,
    transform: [{ scale: pressed ? 0.97 : 1 }],
  });

  const getTextStyle = (pressed: boolean) => ({
    marginLeft: 12,
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: pressed ? colors.primary : colors.charcoal,
    letterSpacing: -0.3,
  });

  return (
    <Animated.View 
      style={{ 
        flexDirection: 'row', 
        gap: 16, 
        marginBottom: 32,
        opacity: animationValue,
        transform: [{
          translateY: animationValue.interpolate({
            inputRange: [0, 1],
            outputRange: [30, 0],
          })
        }],
      }}
    >
      <Pressable
        cssInterop={false}
        style={({ pressed }) => getButtonStyle(pressed)}
        onPress={onGooglePress}
      >
        {({ pressed }) => (
          <>
            <MaterialCommunityIcons name="google" size={24} color="#EA4335" />
            <Typography style={getTextStyle(pressed)}>
              Google
            </Typography>
          </>
        )}
      </Pressable>
      
      <Pressable
        cssInterop={false}
        style={({ pressed }) => getButtonStyle(pressed)}
        onPress={onFacebookPress}
      >
        {({ pressed }) => (
          <>
            <MaterialCommunityIcons name="facebook" size={24} color="#1877F2" />
            <Typography style={getTextStyle(pressed)}>
              Facebook
            </Typography>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
};