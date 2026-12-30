import React, { useRef, useEffect } from 'react';
import { AccessibilityInfo, View, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { AttendanceSummary } from '@/hooks/useHomeData';

interface WelcomeHeroProps {
  userName: string;
  /** Null until a first week has been held. */
  attendance: AttendanceSummary | null;
  animationValue: Animated.Value;
}

export const WelcomeHero: React.FC<WelcomeHeroProps> = ({
  userName,
  attendance,
  animationValue
}) => {
  const { colors } = useThemeTokens();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    let loop: Animated.CompositeAnimation | null = null;
    Promise.resolve(AccessibilityInfo?.isReduceMotionEnabled?.())
      .then(reduced => {
        if (!active || reduced) return;
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(floatAnim, {
              toValue: 1,
              duration: 3000,
              useNativeDriver: true,
            }),
            Animated.timing(floatAnim, {
              toValue: 0,
              duration: 3000,
              useNativeDriver: true,
            }),
          ]),
        );
        loop.start();
      })
      .catch(() => {});
    return () => {
      active = false;
      loop?.stop();
    };
  }, [floatAnim]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <Animated.View
      style={{
        opacity: animationValue,
        transform: [{
          translateY: animationValue.interpolate({
            inputRange: [0, 1],
            outputRange: [50, 0],
          })
        }]
      }}
    >
      <LinearGradient
        colors={[colors.forest, colors.brandEmphasis, '#0A5D47']}
        style={{
          marginHorizontal: 20,
          borderRadius: 24,
          padding: 24,
          marginTop: 20,
          marginBottom: 24,
          shadowColor: colors.shadowTint,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.25,
          shadowRadius: 20,
          elevation: 15,
          overflow: 'hidden',
        }}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Floating Background Elements */}
        <Animated.View
          style={{
            position: 'absolute',
            top: -20,
            right: -20,
            width: 100,
            height: 100,
            backgroundColor: colors.lemongrass + '20',
            borderRadius: 50,
            transform: [{
              translateY: floatAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -10],
              })
            }]
          }}
        />
        
        <Animated.View
          style={{
            position: 'absolute',
            bottom: -30,
            left: -30,
            width: 80,
            height: 80,
            backgroundColor: colors.olive + '15',
            borderRadius: 20,
            transform: [{
              translateY: floatAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 10],
              })
            }]
          }}
        />

        {/* Content */}
        <View style={{ zIndex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{
              width: 50,
              height: 50,
              borderRadius: 25,
              backgroundColor: colors.charcoal + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}>
              <Ionicons name="person" size={24} color={colors.charcoal} />
            </View>
            
            <View style={{ flex: 1 }}>
              <Typography 
                variant="bodySmMuted" 
                style={{ color: colors.charcoal + 'CC', marginBottom: 2 }}
              >
                {getGreeting()}
              </Typography>
              <Typography 
                variant="headingMd" 
                style={{ 
                  color: colors.charcoal, 
                  fontFamily: 'Inter_700Bold',
                  fontSize: 20,
                }}
              >
                {userName}! 👋
              </Typography>
            </View>
          </View>

          {attendance && (
            <View style={{
              flexDirection: 'row',
              backgroundColor: colors.charcoal + '15',
              borderRadius: 16,
              padding: 16,
            }}>
              {[
                { label: 'Weeks Attended', value: String(attendance.present) },
                { label: 'Weeks Held', value: String(attendance.held) },
                { label: 'Attendance', value: `${attendance.percent}%` },
              ].map(({ label, value }) => (
                <View key={label} style={{ alignItems: 'center', flex: 1 }}>
                  <Typography
                    variant="headingSm"
                    style={{ color: colors.charcoal, fontFamily: 'Inter_700Bold', fontSize: 18 }}
                  >
                    {value}
                  </Typography>
                  <Typography variant="bodyXs" style={{ color: colors.charcoal + 'AA', marginTop: 2 }}>
                    {label}
                  </Typography>
                </View>
              ))}
            </View>
          )}
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

export default WelcomeHero;
