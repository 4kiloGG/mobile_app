import React, { useRef } from 'react';
import { View, Image, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

const { height: screenHeight } = Dimensions.get('window');

interface AuthHeroProps {
  title: string;
  subtitle: string;
  illustration: any;
  heroAnim: Animated.Value;
  logoScale: Animated.Value;
  logoRotate: Animated.Value;
  backgroundParallax?: Animated.Value;
}

export const AuthHero: React.FC<AuthHeroProps> = ({
  title,
  subtitle,
  illustration,
  heroAnim,
  logoScale,
  logoRotate,
  backgroundParallax,
}) => {
  const { colors } = useThemeTokens();

  return (
    <Animated.View
      style={{
        height: screenHeight * 0.5,
        opacity: heroAnim,
        transform: [
          {
            scale: heroAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.95, 1],
            })
          },
          backgroundParallax ? {
            translateY: backgroundParallax.interpolate({
              inputRange: [0, 200],
              outputRange: [0, -50],
              extrapolate: 'clamp',
            })
          } : { translateY: 0 }
        ],
      }}
    >
      <LinearGradient
        colors={['#03291F', '#064434', '#0A5D47']}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: 80,
          paddingHorizontal: 24,
          position: 'relative',
        }}
        start={{ x: 0, y: 0 }} 
        end={{ x: 1, y: 1 }}
      >
        {/* Animated Background Elements */}
        <View style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
        }}>
          <LinearGradient 
            colors={['transparent', '#93913920', '#CDCC8015']} 
            style={{ flex: 1 }} 
          />
          
          {/* Floating Geometric Shapes */}
          <Animated.View
            style={{
              position: 'absolute',
              top: '20%',
              right: '10%',
              width: 60,
              height: 60,
              backgroundColor: colors.lemongrass + '20',
              borderRadius: 30,
              transform: [{
                rotate: logoRotate.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '360deg'],
                })
              }],
            }}
          />
          
          <Animated.View
            style={{
              position: 'absolute',
              top: '60%',
              left: '15%',
              width: 40,
              height: 40,
              backgroundColor: colors.olive + '15',
              borderRadius: 8,
              transform: [{
                rotate: logoRotate.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '-180deg'],
                })
              }],
            }}
          />
        </View>
        
        {/* Logo with Enhanced Animation */}
        <Animated.View
          style={{
            alignItems: 'center',
            transform: [
              { scale: logoScale },
              {
                rotate: logoRotate.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '5deg'],
                })
              }
            ],
          }}
        >
          <View style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            backgroundColor: colors.surface + '20',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 20,
            shadowColor: colors.shadowTint,
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.3,
            shadowRadius: 20,
            elevation: 10,
          }}>
            <Image 
              source={illustration} 
              resizeMode="contain" 
              style={{ 
                width: 80, 
                height: 80,
              }} 
            />
          </View>
          
          <Typography 
            variant="headingXL" 
            style={{ 
              color: colors.surface, 
              fontSize: 28,
              fontFamily: 'Inter_700Bold',
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            {title}
          </Typography>
          
          <Typography 
            variant="bodySmMuted" 
            style={{ 
              color: colors.surface + 'CC', 
              textAlign: 'center',
              opacity: 0.9,
            }}
          >
            {subtitle}
          </Typography>
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
};