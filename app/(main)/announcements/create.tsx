import React, { useCallback, useEffect, useRef } from 'react';
import { ScrollView, View, Alert, Pressable, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AnnouncementEditor from '../../../components/composite/AnnouncementEditor';
import { Typography } from '../../../components/primitives/Typography';
import { createAnnouncement } from '../../../services/announcements/announcementsAdmin';
import { useToast } from '../../../components/primitives/Toast';
import { useQueryClient } from '@tanstack/react-query';
import { contentKeys } from '@/services/cache/keys-content';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';

export default function AnnouncementCreateScreen() {
  const router = useRouter();
  const { token, user, isAuthenticated, isAdmin, status } = useAuth();
  const { colors } = useThemeTokens();
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  const client = useQueryClient();
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    if (status !== 'initializing' && (!isAuthenticated || !isAdmin)) {
      try { router.replace('/(auth)/login'); } catch {}
    }
  }, [status, isAuthenticated, isAdmin, router]);

  useEffect(() => {
    // Animate content in
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleBack = () => {
    try {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/announcements');
      }
    } catch {
      router.replace('/announcements');
    }
  };

  const submit = useCallback(async (data: { title: string; body: string; tags: string[] }) => {
    if (!token || !isAdmin) { Alert.alert('Admin required'); return; }
    try {
      const ann = await createAnnouncement(data, token);
      void client.invalidateQueries({ queryKey: contentKeys.announcements.lists() });
      show('Announcement created successfully!', 'success');
      router.replace(`/announcements/${ann.id}`);
    } catch (error) {
      show('Failed to create announcement', 'error');
    }
  }, [token, isAdmin, show, router, client]);

  if (status === 'initializing') return null;
  if (!isAuthenticated || !isAdmin) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header */}
      <LinearGradient
        colors={[colors.primary, colors.primary + 'CC']}
        style={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 24,
        }}
      >
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 20,
        }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={handleBack}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16,
            }}
          >
            <Ionicons name="chevron-back" size={24} color="white" />
          </Pressable>
          
          <View style={{ flex: 1 }}>
            <Typography
              variant="headingLg"
              style={{
                color: 'white',
                fontFamily: 'Inter_700Bold',
                fontSize: 28,
              }}
            >
              Create Announcement
            </Typography>
            <Typography
              variant="bodyXs"
              style={{
                color: 'rgba(255,255,255,0.8)',
                fontFamily: 'Inter_500Medium',
                marginTop: 4,
              }}
            >
              Share important updates with everyone
            </Typography>
          </View>
        </View>

        {/* Icon */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            alignItems: 'center',
          }}
        >
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}>
            <Typography style={{ fontSize: 36 }}>📢</Typography>
          </View>
          
          <Typography
            variant="bodySm"
            style={{
              color: 'rgba(255,255,255,0.9)',
              textAlign: 'center',
              fontFamily: 'Inter_500Medium',
            }}
          >
            Reach your entire community with a single announcement
          </Typography>
        </Animated.View>
      </LinearGradient>

      {/* Form Content */}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            padding: 20,
          }}
        >
          <View style={{
            backgroundColor: colors.surfaceElevated,
            borderRadius: 20,
            padding: 24,
            shadowColor: colors.shadowTint,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 8,
            borderWidth: 1,
            borderColor: colors.borderSubtle,
          }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 20,
            }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.primary + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <Ionicons name="create-outline" size={20} color={colors.primary} />
              </View>
              <Typography
                variant="headingSm"
                style={{
                  color: colors.charcoal,
                  fontFamily: 'Inter_700Bold',
                }}
              >
                Announcement Details
              </Typography>
            </View>
            
            <AnnouncementEditor 
              onSubmit={submit} 
              submitLabel="Create Announcement"
            />
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}
