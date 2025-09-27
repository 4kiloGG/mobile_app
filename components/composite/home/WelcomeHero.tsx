import React, { useRef, useEffect } from 'react';
import { View, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

const { width: screenWidth } = Dimensions.get('window');

interface WelcomeHeroProps {
  userName: string;
  streakDays?: number;
  totalPoints?: number;
  animationValue: Animated.Value;
}

export const WelcomeHero: React.FC<WelcomeHeroProps> = ({
  userName,
  streakDays = 7,
  totalPoints = 1250,
  animationValue
}) => {
  const { colors } = useThemeTokens();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Floating animation for background elements
    Animated.loop(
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
      ])
    ).start();
  }, []);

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
        colors={[colors.primary, colors.brandEmphasis, '#0A5D47']}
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

            {/* Daily streak badge */}
            <View style={{
              backgroundColor: colors.charcoal + '20',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 20,
              flexDirection: 'row',
              alignItems: 'center',
            }}>
              <Ionicons name="flame" size={16} color={colors.accentYellow} />
              <Typography 
                variant="bodySm" 
                style={{ 
                  color: colors.charcoal, 
                  marginLeft: 4,
                  fontFamily: 'Inter_600SemiBold',
                }}
              >
                {streakDays}
              </Typography>
            </View>
          </View>

          {/* Stats Row */}
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: colors.charcoal + '15',
            borderRadius: 16,
            padding: 16,
          }}>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Typography 
                variant="headingSm" 
                style={{ 
                  color: colors.charcoal, 
                  fontFamily: 'Inter_700Bold',
                  fontSize: 18,
                }}
              >
                {totalPoints.toLocaleString()}
              </Typography>
              <Typography 
                variant="bodyXs" 
                style={{ color: colors.charcoal + 'AA', marginTop: 2 }}
              >
                Total Points
              </Typography>
            </View>

            <View style={{
              width: 1,
              height: 30,
              backgroundColor: colors.charcoal + '30',
            }} />

            <View style={{ alignItems: 'center', flex: 1 }}>
              <Typography 
                variant="headingSm" 
                style={{ 
                  color: colors.charcoal, 
                  fontFamily: 'Inter_700Bold',
                  fontSize: 18,
                }}
              >
                {streakDays}
              </Typography>
              <Typography 
                variant="bodyXs" 
                style={{ color: colors.charcoal + 'AA', marginTop: 2 }}
              >
                Day Streak
              </Typography>
            </View>

            <View style={{
              width: 1,
              height: 30,
              backgroundColor: colors.charcoal + '30',
            }} />

            <View style={{ alignItems: 'center', flex: 1 }}>
              <Typography 
                variant="headingSm" 
                style={{ 
                  color: colors.charcoal, 
                  fontFamily: 'Inter_700Bold',
                  fontSize: 18,
                }}
              >
                85%
              </Typography>
              <Typography 
                variant="bodyXs" 
                style={{ color: colors.charcoal + 'AA', marginTop: 2 }}
              >
                Progress
              </Typography>
            </View>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

export default WelcomeHero;