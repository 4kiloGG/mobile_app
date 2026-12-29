import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Alert, ScrollView, Animated, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import CompleteProfileForm from '@/components/forms/CompleteProfileForm';
import { useAuth } from '@/contexts/AuthContext';
import { updateMyProfile } from '@/services/profile';
import { CompleteProfileInput } from '@/schemas/profile';
import ModalNotice from '@/components/primitives/ModalNotice';
import { useThemeTokens } from '@/contexts/ThemeContext';

export default function CompleteProfileScreen() {
  const { token, user, markProfileComplete } = useAuth();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const { colors } = useThemeTokens();
  
  // Animation setup
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const heroAnim = useRef(new Animated.Value(0)).current;
  const formAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entrance animation choreography
    Animated.sequence([
      // Hero appears first
      Animated.timing(heroAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      // Form slides up slightly after
      Animated.timing(formAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Overall container fade
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleSubmit = async (data: CompleteProfileInput) => {
    if (!token) return Alert.alert('Not authenticated');
    setSaving(true);
    try {
      const res = await updateMyProfile(token, data);
      if (res.profile_complete) {
        markProfileComplete();
        setShowDone(true);
      } else {
        Alert.alert('Still incomplete', 'Please fill all fields to continue');
      }
    } catch (e: any) {
      // M1: handle batch_year_too_old returned by the backend
      const code = e?.code || '';
      const msg: string = e?.message || '';
      if (code === 'batch_year_too_old' || msg.toLowerCase().includes('batch_year_too_old')) {
        Alert.alert(
          'Batch year too old',
          'The year you selected is too far in the past. Please choose a more recent batch year.',
        );
      } else {
        Alert.alert('Update failed', msg || 'Unknown error');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <View className="flex-1">
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Background gradient */}
      <LinearGradient
        colors={['#03291F', '#064434', '#0A5D47']}
        className="absolute inset-0"
      />
      
      <Animated.View 
        className="flex-1"
        style={{ 
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }}
      >
        <ScrollView 
          className="flex-1"
          contentContainerStyle={{ 
            flexGrow: 1,
            paddingBottom: 32 
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Section */}
          <Animated.View
            style={{
              height: 280,
              alignItems: 'center',
              justifyContent: 'center',
              paddingTop: 80,
              paddingHorizontal: 24,
              opacity: heroAnim,
              transform: [{
                scale: heroAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.95, 1],
                })
              }],
            }}
          >
            <View style={{
              width: 100,
              height: 100,
              borderRadius: 50,
              backgroundColor: colors.surface + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
            }}>
              <View style={{
                width: 60,
                height: 60,
                borderRadius: 30,
                backgroundColor: colors.lemongrass,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Text style={{ fontSize: 24, color: colors.forest }}>👤</Text>
              </View>
            </View>
            
            <Text style={{
              color: colors.surface,
              fontSize: 26,
              fontWeight: 'bold',
              textAlign: 'center',
              marginBottom: 8,
            }}>
              Complete Your Profile
            </Text>
            
            <Text style={{
              color: colors.surface + 'CC',
              fontSize: 16,
              textAlign: 'center',
              opacity: 0.9,
              lineHeight: 22,
            }}>
              Add a few details to personalize your experience
            </Text>
          </Animated.View>
          
          {/* Form Container */}
          <Animated.View
            style={{
              flex: 1,
              marginTop: -40,
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              backgroundColor: colors.surface,
              paddingHorizontal: 24,
              paddingTop: 40,
              paddingBottom: 40,
              shadowColor: colors.shadowTint,
              shadowOffset: { width: 0, height: -8 },
              shadowOpacity: 0.15,
              shadowRadius: 25,
              elevation: 25,
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            <View style={{
              height: 5,
              width: 48,
              backgroundColor: colors.borderSubtle,
              borderRadius: 3,
              alignSelf: 'center',
              marginBottom: 24,
              opacity: 0.6,
            }} />
            
            <CompleteProfileForm 
              onSubmit={handleSubmit} 
              loading={saving}
              animationValue={formAnim}
            />
          </Animated.View>
        </ScrollView>
      </Animated.View>
      
      <ModalNotice
        open={showDone}
        title="Profile Complete!"
        message="Your profile is now complete and pending admin approval. You'll receive access once approved."
        confirmLabel="Continue"
        onConfirm={() => { setShowDone(false); router.replace('/(auth)/login'); }}
        onClose={() => { setShowDone(false); router.replace('/(auth)/login'); }}
      />
    </View>
  );
}
