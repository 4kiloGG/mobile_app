import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Pressable, Animated } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import { useToast } from '@/components/primitives/Toast';
import AnnouncementEditor from '@/components/composite/AnnouncementEditor';
import { getAnnouncement, Announcement } from '@/services/announcements/announcements';
import { updateAnnouncement } from '@/services/announcements/announcementsAdmin';

const gradientColors = [
  ['#667eea', '#764ba2'] as const,
  ['#f093fb', '#f5576c'] as const,
  ['#4facfe', '#00f2fe'] as const,
  ['#43e97b', '#38f9d7'] as const,
];

export default function EditAnnouncementScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isAuthenticated, isAdmin, status } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  
  // Random gradient for visual variety
  const announcementGradient = gradientColors[Math.floor(Math.random() * gradientColors.length)];

  useEffect(() => {
    if (status !== 'initializing' && (!isAuthenticated || !isAdmin)) {
      try { router.replace('/(auth)/login'); } catch {}
    }
  }, [status, isAuthenticated, isAdmin, router]);

  useEffect(() => {
    if (!id) return;
    
    const loadAnnouncement = async () => {
      try {
        setLoading(true);
        const announcementData = await getAnnouncement(id);
        setAnnouncement(announcementData);
        setError(null);
      } catch (err) {
        setError('Failed to load announcement');
        console.error('Error loading announcement:', err);
      } finally {
        setLoading(false);
      }
    };

    loadAnnouncement();
  }, [id, token]);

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
        router.replace(`/announcements/${id}`);
      }
    } catch {
      router.replace('/announcements');
    }
  };

  if (status === 'initializing' || loading) return null;
  if (!isAuthenticated || !isAdmin) return null;
  if (error || !announcement) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.bg,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}>
        <Typography variant="headingSm" style={{ color: colors.charcoal, marginBottom: 8 }}>
          {error || 'Announcement not found'}
        </Typography>
        <Pressable onPress={handleBack}>
          <Typography style={{ color: colors.primary }}>Go back</Typography>
        </Pressable>
      </View>
    );
  }

  async function onSubmit(data: any) {
    if (!token || !id) throw new Error('Not authenticated');
    try {
      await updateAnnouncement(id, data, token);
      show('Announcement updated successfully!', 'success');
      router.replace(`/announcements/${id}` as any);
    } catch (error) {
      show('Failed to update announcement', 'error');
    }
  }

  const createdDate = new Date(announcement.created_at);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header */}
      <LinearGradient
        colors={announcementGradient}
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
              Edit Announcement
            </Typography>
            <Typography
              variant="bodyXs"
              style={{
                color: 'rgba(255,255,255,0.8)',
                fontFamily: 'Inter_500Medium',
                marginTop: 4,
              }}
            >
              Update announcement content and details
            </Typography>
          </View>
        </View>

        {/* Megaphone Icon and Content */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 16,
            backgroundColor: 'rgba(255,255,255,0.9)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 20,
            shadowColor: 'rgba(0,0,0,0.2)',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 1,
            shadowRadius: 8,
            elevation: 8,
          }}>
            <Typography
              style={{
                fontSize: 32,
              }}
            >
              📢
            </Typography>
          </View>

          <View style={{ flex: 1 }}>
            <Typography
              variant="headingSm"
              style={{
                color: 'white',
                fontFamily: 'Inter_700Bold',
                fontSize: 20,
                marginBottom: 8,
                textShadowColor: 'rgba(0,0,0,0.3)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 3,
              }}
              numberOfLines={2}
            >
              {announcement.title}
            </Typography>
            
            <Typography
              variant="bodySm"
              style={{
                color: 'rgba(255,255,255,0.9)',
                fontFamily: 'Inter_500Medium',
                lineHeight: 20,
              }}
            >
              Keep your community informed with updated announcements.
            </Typography>
          </View>
        </Animated.View>
      </LinearGradient>

      {/* Form Content */}
      <ScrollView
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
                backgroundColor: announcementGradient[0] + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <Ionicons name="create-outline" size={20} color={announcementGradient[0]} />
              </View>
              <Typography
                variant="headingSm"
                style={{
                  color: colors.charcoal,
                  fontFamily: 'Inter_700Bold',
                }}
              >
                Update Announcement
              </Typography>
            </View>
            
            <AnnouncementEditor 
              initial={{
                title: announcement.title,
                body: announcement.body,
                tags: announcement.tags || undefined,
                image_path: announcement.image_path,
                image_alt: announcement.image_alt,
              }}
              onSubmit={onSubmit} 
              submitLabel="Update Announcement"
            />
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}