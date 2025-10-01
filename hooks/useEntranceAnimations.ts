import { useRef, useEffect } from 'react';
import { Animated, StatusBar } from 'react-native';
import { timing, springs } from '@/theme/motion';

export interface EntranceAnimations {
  heroAnim: Animated.Value;
  fadeAnim: Animated.Value;
  slideAnim: Animated.Value;
  formAnim: Animated.Value;
  logoScale: Animated.Value;
  logoRotate: Animated.Value;
  socialButtonsAnim: Animated.Value;
  formFieldsAnim: Animated.Value;
}

export function useEntranceAnimations(): EntranceAnimations {
  // Animation values
  const heroAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const formAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const logoRotate = useRef(new Animated.Value(0)).current;
  const socialButtonsAnim = useRef(new Animated.Value(0)).current;
  const formFieldsAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    StatusBar.setBarStyle('light-content', true);
    
    // Stage 1: Hero section with logo animation
    Animated.parallel([
      Animated.timing(heroAnim, {
        toValue: 1,
        duration: timing.pageTransition,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(300),
        Animated.spring(logoScale, {
          toValue: 1,
          ...springs.bouncy,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(logoRotate, {
        toValue: 1,
        duration: timing.pageTransition * 1.5,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Stage 2: Form section with staggered elements
      Animated.sequence([
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: timing.pageTransition,
            useNativeDriver: true,
          }),
          Animated.spring(slideAnim, {
            toValue: 0,
            ...springs.snappy,
            useNativeDriver: true,
          }),
        ]),
        Animated.stagger(150, [
          Animated.timing(formAnim, {
            toValue: 1,
            duration: timing.pageTransition,
            useNativeDriver: true,
          }),
          Animated.timing(socialButtonsAnim, {
            toValue: 1,
            duration: timing.pageTransition,
            useNativeDriver: true,
          }),
          Animated.timing(formFieldsAnim, {
            toValue: 1,
            duration: timing.pageTransition,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    });
  }, []);

  return {
    heroAnim,
    fadeAnim,
    slideAnim,
    formAnim,
    logoScale,
    logoRotate,
    socialButtonsAnim,
    formFieldsAnim,
  };
}