import React, { useRef, useEffect } from 'react';
import { View, Pressable, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface QuickAction {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
  onPress: () => void;
  badge?: number;
}

interface QuickActionGridProps {
  actions: QuickAction[];
  animationValue: Animated.Value;
}

export const QuickActionGrid: React.FC<QuickActionGridProps> = ({
  actions,
  animationValue
}) => {
  const { colors } = useThemeTokens();

  return (
    <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
      <Animated.View
        style={{
          opacity: animationValue,
          transform: [{
            translateY: animationValue.interpolate({
              inputRange: [0, 1],
              outputRange: [30, 0],
            })
          }]
        }}
      >
        <View style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 12,
        }}>
          {actions.map((action, index) => (
            <QuickActionButton
              key={action.id}
              action={action}
              index={index}
              animationValue={animationValue}
            />
          ))}
        </View>
      </Animated.View>
    </View>
  );
};

interface QuickActionButtonProps {
  action: QuickAction;
  index: number;
  animationValue: Animated.Value;
}

const QuickActionButton: React.FC<QuickActionButtonProps> = ({
  action,
  index,
  animationValue
}) => {
  const { colors } = useThemeTokens();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const buttonWidth = '48%'; // For 2 columns

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
      friction: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 4,
    }).start();
  };

  return (
    <Animated.View
      style={{
        width: buttonWidth,
        transform: [
          { scale: scaleAnim },
          {
            translateY: animationValue.interpolate({
              inputRange: [0, 1],
              outputRange: [50 + (index * 10), 0],
            })
          }
        ],
        opacity: animationValue,
      }}
    >
      <Pressable
        onPress={action.onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{
          borderRadius: 20,
          overflow: 'hidden',
          shadowColor: colors.shadowTint,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 12,
          elevation: 8,
        }}
      >
        <LinearGradient
          colors={action.gradient}
          style={{
            padding: 20,
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 120,
            position: 'relative',
          }}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {/* Background decoration */}
          <View
            style={{
              position: 'absolute',
              top: -10,
              right: -10,
              width: 40,
              height: 40,
              backgroundColor: 'rgba(255,255,255,0.2)',
              borderRadius: 20,
            }}
          />

          {/* Badge */}
          {action.badge && (
            <View
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                backgroundColor: colors.statusError,
                borderRadius: 10,
                minWidth: 20,
                height: 20,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 6,
              }}
            >
              <Typography
                variant="bodyXs"
                style={{
                  color: colors.surface,
                  fontSize: 11,
                  fontFamily: 'Inter_600SemiBold',
                }}
              >
                {action.badge > 99 ? '99+' : action.badge}
              </Typography>
            </View>
          )}

          {/* Icon */}
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: 'rgba(255,255,255,0.25)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            <Ionicons name={action.icon} size={24} color="white" />
          </View>

          {/* Title */}
          <Typography
            variant="bodySm"
            style={{
              color: 'white',
              textAlign: 'center',
              fontFamily: 'Inter_600SemiBold',
              fontSize: 14,
            }}
          >
            {action.title}
          </Typography>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
};

export default QuickActionGrid;