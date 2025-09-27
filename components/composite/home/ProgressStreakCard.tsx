import React, { useRef, useEffect } from 'react';
import { View, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface ProgressStreakCardProps {
  currentStreak: number;
  weeklyGoal: number;
  completedDays: number;
  animationValue: Animated.Value;
}

export const ProgressStreakCard: React.FC<ProgressStreakCardProps> = ({
  currentStreak,
  weeklyGoal = 7,
  completedDays = 5,
  animationValue
}) => {
  const { colors } = useThemeTokens();
  const progressAnim = useRef(new Animated.Value(0)).current;
  const streakPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Animate progress bar
    Animated.timing(progressAnim, {
      toValue: completedDays / weeklyGoal,
      duration: 1500,
      useNativeDriver: false,
    }).start();

    // Pulse animation for streak flame
    Animated.loop(
      Animated.sequence([
        Animated.timing(streakPulse, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(streakPulse, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [completedDays, weeklyGoal]);

  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
      <Animated.View
        style={{
          opacity: animationValue,
          transform: [{
            translateY: animationValue.interpolate({
              inputRange: [0, 1],
              outputRange: [40, 0],
            })
          }]
        }}
      >
        <LinearGradient
          colors={[colors.accentBlue, colors.accentPurple]}
          style={{
            borderRadius: 20,
            padding: 20,
            shadowColor: colors.shadowTint,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.2,
            shadowRadius: 15,
            elevation: 10,
          }}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {/* Header */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 20,
          }}>
            <View>
              <Typography
                variant="headingSm"
                style={{
                  color: 'white',
                  fontFamily: 'Inter_700Bold',
                  fontSize: 18,
                  marginBottom: 4,
                }}
              >
                Weekly Progress
              </Typography>
              <Typography
                variant="bodySmMuted"
                style={{
                  color: 'rgba(255,255,255,0.8)',
                  fontSize: 13,
                }}
              >
                {completedDays} of {weeklyGoal} days completed
              </Typography>
            </View>

            <Animated.View
              style={{
                transform: [{ scale: streakPulse }],
                alignItems: 'center',
              }}
            >
              <View style={{
                backgroundColor: 'rgba(255,255,255,0.2)',
                borderRadius: 20,
                paddingHorizontal: 12,
                paddingVertical: 8,
                flexDirection: 'row',
                alignItems: 'center',
              }}>
                <Ionicons name="flame" size={18} color={colors.accentYellow} />
                <Typography
                  variant="bodySm"
                  style={{
                    color: 'white',
                    marginLeft: 6,
                    fontFamily: 'Inter_700Bold',
                  }}
                >
                  {currentStreak}
                </Typography>
              </View>
            </Animated.View>
          </View>

          {/* Progress Bar */}
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.2)',
            borderRadius: 12,
            height: 8,
            marginBottom: 20,
            overflow: 'hidden',
          }}>
            <Animated.View
              style={{
                backgroundColor: 'white',
                height: '100%',
                borderRadius: 12,
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              }}
            />
          </View>

          {/* Days of Week */}
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            {days.map((day, index) => {
              const isCompleted = index < completedDays;
              const isToday = index === completedDays && completedDays < weeklyGoal;
              
              return (
                <View
                  key={index}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: isCompleted 
                      ? 'white' 
                      : isToday 
                        ? 'rgba(255,255,255,0.4)'
                        : 'rgba(255,255,255,0.1)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: isToday ? 2 : 0,
                    borderColor: 'white',
                  }}
                >
                  {isCompleted && (
                    <Ionicons name="checkmark" size={18} color={colors.accentBlue} />
                  )}
                  {!isCompleted && (
                    <Typography
                      variant="bodyXs"
                      style={{
                        color: isToday ? 'white' : 'rgba(255,255,255,0.6)',
                        fontFamily: 'Inter_600SemiBold',
                        fontSize: 12,
                      }}
                    >
                      {day}
                    </Typography>
                  )}
                </View>
              );
            })}
          </View>
        </LinearGradient>
      </Animated.View>
    </View>
  );
};

export default ProgressStreakCard;