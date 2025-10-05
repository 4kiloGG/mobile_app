import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useThemeTokens } from '@/contexts/ThemeContext';

// Animated wrapper around stroke-dashoffset for spinner effect around face outline
interface FaceLoaderProps { size?: number; }
const FaceLoader: React.FC<FaceLoaderProps>= ({ size = 120 }) => {
  const { colors, mode } = useThemeTokens();
  const animated = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(animated, {
        toValue: 1,
        duration: 1800,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [animated]);

  const strokeDashoffset = animated.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 2 * Math.PI * (size * 0.45)],
  });

  const AnimatedCircle = Animated.createAnimatedComponent(Circle);

  const faceRadius = size * 0.45;
  const eyeOffsetX = faceRadius * 0.35;
  const eyeOffsetY = faceRadius * 0.2;
  const eyeR = faceRadius * 0.07;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Defs>
        <LinearGradient id="glow" x1="0%" y1="0%" x2="100%" y2="0%">
          {(mode === 'light'
            ? [
                <Stop key="l1" offset="0%" stopColor={colors.accentBlue} />,
                <Stop key="l2" offset="50%" stopColor={colors.accentPurple} />,
                <Stop key="l3" offset="100%" stopColor={colors.accentGreen} />,
              ]
            : [
                <Stop key="d1" offset="0%" stopColor={colors.accentPurple} />,
                <Stop key="d2" offset="50%" stopColor={colors.accentBlue} />,
                <Stop key="d3" offset="100%" stopColor={colors.accent} />,
              ])}
        </LinearGradient>
      </Defs>
      {/* Static face shape */}
      <Circle cx={size/2} cy={size/2} r={faceRadius} stroke={colors.surface} strokeWidth={4} fill={colors.bg} />
      <Circle cx={size/2 - eyeOffsetX} cy={size/2 - eyeOffsetY} r={eyeR} fill={colors.charcoal} />
      <Circle cx={size/2 + eyeOffsetX} cy={size/2 - eyeOffsetY} r={eyeR} fill={colors.charcoal} />
      {/* Smile */}
      <Path d={`M ${size/2 - faceRadius*0.5} ${size/2 + faceRadius*0.25} Q ${size/2} ${size/2 + faceRadius*0.55} ${size/2 + faceRadius*0.5} ${size/2 + faceRadius*0.25}`} stroke={colors.olive} strokeWidth={4} strokeLinecap="round" fill="none" />
      {/* Orbiting gradient ring */}
      <AnimatedCircle
        cx={size/2}
        cy={size/2}
        r={faceRadius}
        stroke="url(#glow)"
        strokeWidth={6}
        strokeDasharray={2 * Math.PI * faceRadius}
        strokeDashoffset={strokeDashoffset as any}
        strokeLinecap="round"
        fill="transparent"
        opacity={0.95}
      />
    </Svg>
  );
};

export default FaceLoader;
