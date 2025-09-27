import React, { useRef, useEffect } from 'react';
import { View, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

const { width, height } = Dimensions.get('window');

export const AppLoader: React.FC = () => {
  const { colors } = useThemeTokens();
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const lightningAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Entry animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();

    // Continuous animations
    const rotationAnimation = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      })
    );

    const lightningAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(lightningAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(lightningAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.delay(600),
      ])
    );

    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );

    rotationAnimation.start();
    lightningAnimation.start();
    pulseAnimation.start();

    return () => {
      rotationAnimation.stop();
      lightningAnimation.stop();
      pulseAnimation.stop();
    };
  }, []);

  const lightningRotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const lightningOpacity = lightningAnim.interpolate({
    inputRange: [0, 0.3, 0.7, 1],
    outputRange: [0.3, 1, 0.8, 0.3],
  });

  const lightningScale = lightningAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.2, 1],
  });

  return (
    <View style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 50,
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      {/* Background Gradient */}
      <LinearGradient
        colors={[colors.bg, colors.surface, colors.bg]}
        style={{
          position: 'absolute',
          width: width,
          height: height,
        }}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
          alignItems: 'center',
        }}
      >
        {/* Lightning Ring */}
        <Animated.View
          style={{
            position: 'absolute',
            width: 140,
            height: 140,
            borderRadius: 70,
            borderWidth: 2,
            borderColor: colors.primary + '40',
            transform: [
              { rotate: lightningRotation },
              { scale: lightningScale }
            ],
            opacity: lightningOpacity,
          }}
        >
          {/* Lightning bolts around the circle */}
          {[0, 60, 120, 180, 240, 300].map((angle, index) => (
            <Animated.View
              key={angle}
              style={{
                position: 'absolute',
                top: -8,
                left: 66,
                transform: [{ rotate: `${angle}deg` }],
                opacity: lightningAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.5, 1],
                }),
              }}
            >
              <Ionicons 
                name="flash" 
                size={16} 
                color={colors.primary}
                style={{
                  shadowColor: colors.primary,
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.8,
                  shadowRadius: 4,
                }}
              />
            </Animated.View>
          ))}
        </Animated.View>

        {/* Central Logo/Icon */}
        <Animated.View
          style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ scale: pulseAnim }],
            shadowColor: colors.shadowTint,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.3,
            shadowRadius: 16,
            elevation: 15,
          }}
        >
          <LinearGradient
            colors={[colors.primary, colors.brandEmphasis]}
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 40,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="school" size={32} color={colors.surface} />
          </LinearGradient>
        </Animated.View>

        {/* Loading Text */}
        <Animated.View
          style={{
            marginTop: 40,
            alignItems: 'center',
            opacity: fadeAnim,
          }}
        >
          <Typography
            variant="headingSm"
            style={{
              color: colors.charcoal,
              fontFamily: 'Inter_700Bold',
              fontSize: 18,
              marginBottom: 8,
              textAlign: 'center',
            }}
          >
            Getting Ready
          </Typography>
          
          <Typography
            variant="bodySmMuted"
            style={{
              color: colors.textMuted,
              textAlign: 'center',
              fontSize: 14,
            }}
          >
            Preparing your experience...
          </Typography>

          {/* Animated dots */}
          <View style={{
            flexDirection: 'row',
            marginTop: 16,
            gap: 6,
          }}>
            {[0, 1, 2].map((index) => (
              <Animated.View
                key={index}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: colors.primary,
                  opacity: lightningAnim.interpolate({
                    inputRange: [0, 0.33, 0.66, 1],
                    outputRange: index === 0 ? [1, 0.3, 0.3, 1] :
                               index === 1 ? [0.3, 1, 0.3, 0.3] :
                               [0.3, 0.3, 1, 0.3],
                  }),
                }}
              />
            ))}
          </View>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

export default AppLoader;