import React from 'react';
import { View, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface AuthFormContainerProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  fadeAnim: Animated.Value;
  slideAnim: Animated.Value;
  formAnim: Animated.Value;
}

export const AuthFormContainer: React.FC<AuthFormContainerProps> = ({
  title,
  subtitle,
  children,
  fadeAnim,
  slideAnim,
  formAnim,
}) => {
  const { colors } = useThemeTokens();
  const insets = useSafeAreaInsets();

  return (
    <Animated.View
      style={{
        flex: 1,
        marginTop: -40,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        backgroundColor: colors.surface,
        paddingHorizontal: 24,
        paddingTop: 40,
        paddingBottom: insets.bottom + 40,
        shadowColor: colors.shadowTint,
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.15,
        shadowRadius: 25,
        elevation: 25,
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
        position: 'relative',
      }}
    >
      {/* Subtle gradient overlay */}
      <LinearGradient
        colors={[colors.surface + '00', colors.surface]}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 20,
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
        }}
      />

      {/* Enhanced Handle & Header */}
      <Animated.View 
        style={{ 
          alignItems: 'center', 
          marginBottom: 32,
          opacity: formAnim,
          transform: [{
            translateY: formAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            })
          }],
        }}
      >
        <View style={{
          height: 5,
          width: 48,
          backgroundColor: colors.borderSubtle,
          borderRadius: 3,
          marginBottom: 24,
          opacity: 0.6,
        }} />
        
        <View style={{ alignItems: 'center', marginBottom: 8 }}>
          <Typography 
            variant="headingXL" 
            style={{ 
              color: colors.charcoal,
              fontSize: 24,
              fontFamily: 'Inter_700Bold',
              marginBottom: 4,
            }}
          >
            {title}
          </Typography>
          <View style={{
            width: 40,
            height: 2,
            backgroundColor: colors.primary,
            borderRadius: 1,
            marginBottom: 12,
          }} />
        </View>
        
        <Typography 
          variant="bodySmMuted" 
          style={{ 
            color: colors.textMuted,
            textAlign: 'center',
            lineHeight: 22,
          }}
        >
          {subtitle}
        </Typography>
      </Animated.View>

      {children}
    </Animated.View>
  );
};