import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router';
import { View, ScrollView, ActivityIndicator, Pressable, ImageBackground, Animated, Alert, Share } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import { Skeleton } from '@/components/primitives/Skeleton';
import TagChip from '@/components/primitives/TagChip';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAnnouncement, Announcement, announcementsEvents } from '@/services/announcements/announcements';
import { updateAnnouncement, deleteAnnouncement } from '@/services/announcements/announcementsAdmin';
import { useToast } from '@/components/primitives/Toast';
import AnnouncementEditor from '@/components/composite/AnnouncementEditor';
import { useAuth } from '@/contexts/AuthContext';
import { formatRelative, formatAbsolute } from '@/utils/relative-time';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface DetailState {
  item: Announcement | null;
  loading: boolean;
  error: string | null;
  editing: boolean;
  deleting: boolean;
}

export default function AnnouncementDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { token, user } = useAuth();
  const { show } = useToast();
  const [state, setState] = useState<DetailState>({ item: null, loading: true, error: null, editing: false, deleting: false });
  const { colors, mode } = useThemeTokens();
  const insets = useSafeAreaInsets();
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setState(s => ({ ...s, loading: true, error: null }));
      const data = await getAnnouncement(id);
      setState(s => ({ ...s, item: data, loading: false, error: null }));
      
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
    } catch (e: any) {
      setState(s => ({ ...s, item: null, loading: false, error: e?.message || 'Failed to load announcement' }));
    }
  }, [id, fadeAnim, slideAnim]);

  useEffect(() => { load(); }, [load]);

  // Helper functions
  const nav: any = useNavigation();
  const handleBack = () => {
    try {
      if (nav?.canGoBack?.()) {
        router.back();
      } else {
        router.replace('/announcements');
      }
    } catch {
      router.replace('/announcements');
    }
  };

  const handleShare = async () => {
    if (!state.item) return;
    try {
      await Share.share({
        message: `${state.item.title}\n\n${state.item.body}`,
        title: state.item.title,
      });
    } catch (error) {
      console.log('Error sharing:', error);
    }
  };

  const isAdmin = user?.role === 'admin';
  
  // Safety: if role not admin but editing somehow active (e.g., stale state) reset.
  if (!isAdmin && state.editing) {
    setState(s => s.editing ? { ...s, editing: false } : s);
  }

  const handleEditSubmit = async (data: { title: string; body: string; tags: string[] }) => {
    if (!token || !state.item) return;
    const updated = await updateAnnouncement(state.item.id, data, token);
    setState(s => ({ ...s, item: updated, editing: false }));
    announcementsEvents.emit('updated', updated);
    show('Announcement updated', 'success');
  };

  const handleDelete = async () => {
    if (!token || !state.item) return;
    
    Alert.alert(
      'Delete Announcement',
      'Are you sure you want to delete this announcement? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            setState(s => ({ ...s, deleting: true }));
            try {
              await deleteAnnouncement(state.item!.id, token);
              announcementsEvents.emit('deleted', state.item!.id);
              show('Announcement deleted', 'success');
              router.replace('/announcements');
            } catch (e) {
              show('Delete failed', 'error');
            } finally {
              setState(s => ({ ...s, deleting: false }));
            }
          }
        }
      ]
    );
  };

  // Loading State
  if (state.loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {/* Header Skeleton */}
        <View style={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 20,
        }}>
          <Skeleton width={100} height={20} className="rounded mb-4" />
          <Skeleton width="100%" height={200} className="rounded-2xl mb-4" />
        </View>
        
        {/* Content Skeleton */}
        <View style={{ paddingHorizontal: 20 }}>
          <Skeleton width="90%" height={32} className="rounded mb-3" />
          <Skeleton width="60%" height={16} className="rounded mb-4" />
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 24 }}>
            <Skeleton width={80} height={28} className="rounded-full" />
            <Skeleton width={100} height={28} className="rounded-full" />
          </View>
          <Skeleton width="100%" height={20} className="rounded mb-3" />
          <Skeleton width="100%" height={20} className="rounded mb-3" />
          <Skeleton width="80%" height={20} className="rounded" />
        </View>
      </View>
    );
  }

  // Error State
  if (state.error) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.bg,
        paddingTop: insets.top + 60,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <View style={{
          backgroundColor: colors.surfaceElevated,
          borderRadius: 20,
          padding: 32,
          alignItems: 'center',
          borderWidth: 2,
          borderColor: '#ef4444' + '40',
          borderStyle: 'dashed',
        }}>
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: '#ef4444' + '20',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}>
            <Ionicons name="alert-circle" size={40} color="#ef4444" />
          </View>
          <Typography
            variant="headingSm"
            style={{
              color: colors.charcoal,
              textAlign: 'center',
              marginBottom: 8,
              fontFamily: 'Inter_600SemiBold',
            }}
          >
            Failed to Load
          </Typography>
          <Typography
            variant="bodySmMuted"
            style={{
              color: colors.textMuted,
              textAlign: 'center',
              marginBottom: 24,
              lineHeight: 20,
            }}
          >
            {state.error}
          </Typography>
          <Pressable
            onPress={load}
            style={{
              backgroundColor: colors.primary,
              paddingHorizontal: 24,
              paddingVertical: 12,
              borderRadius: 20,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="refresh" size={16} color={colors.surface} style={{ marginRight: 8 }} />
            <Typography
              style={{
                color: colors.surface,
                fontFamily: 'Inter_600SemiBold',
              }}
            >
              Try Again
            </Typography>
          </Pressable>
        </View>
      </View>
    );
  }

  // Not Found State
  if (!state.item) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.bg,
        paddingTop: insets.top + 60,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <View style={{
          backgroundColor: colors.surfaceElevated,
          borderRadius: 20,
          padding: 32,
          alignItems: 'center',
          borderWidth: 2,
          borderColor: colors.primary + '40',
          borderStyle: 'dashed',
        }}>
          <Typography style={{ fontSize: 64, marginBottom: 16 }}>📢</Typography>
          <Typography
            variant="headingSm"
            style={{
              color: colors.charcoal,
              textAlign: 'center',
              marginBottom: 8,
              fontFamily: 'Inter_600SemiBold',
            }}
          >
            Announcement Not Found
          </Typography>
          <Typography
            variant="bodySmMuted"
            style={{
              color: colors.textMuted,
              textAlign: 'center',
              marginBottom: 24,
              lineHeight: 20,
            }}
          >
            This announcement may have been removed or doesn't exist.
          </Typography>
          <Pressable
            onPress={handleBack}
            style={{
              backgroundColor: colors.primary,
              paddingHorizontal: 24,
              paddingVertical: 12,
              borderRadius: 20,
            }}
          >
            <Typography
              style={{
                color: colors.surface,
                fontFamily: 'Inter_600SemiBold',
              }}
            >
              Go Back
            </Typography>
          </Pressable>
        </View>
      </View>
    );
  }

  const { title, body, created_at, tags, id: annId, image_path, image_alt } = state.item;
  const uri = state.item.image_url || image_path;

  // Editing State
  if (state.editing) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 20,
          backgroundColor: colors.surfaceElevated,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderSubtle,
        }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <Pressable
              onPress={() => setState(s => ({ ...s, editing: false }))}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Ionicons name="chevron-back" size={24} color={colors.primary} />
              <Typography
                style={{
                  color: colors.primary,
                  fontFamily: 'Inter_600SemiBold',
                  marginLeft: 4,
                }}
              >
                Cancel
              </Typography>
            </Pressable>
          </View>
        </View>
        
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        >
          <AnnouncementEditor
            initial={{ title, body, tags: (tags || undefined), image_path, image_alt }}
            submitLabel="Update Announcement"
            onSubmit={handleEditSubmit}
            onCancel={() => setState(s => ({ ...s, editing: false }))}
          />
        </ScrollView>
      </View>
    );
  }

  // Main Content
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header with Image or Gradient */}
      <View style={{ position: 'relative' }}>
        {uri ? (
          <ImageBackground
            source={{ uri }}
            style={{
              width: '100%',
              height: 300,
              justifyContent: 'flex-end',
            }}
            resizeMode="cover"
          >
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.8)']}
              style={{
                paddingTop: insets.top + 60,
                paddingHorizontal: 20,
                paddingBottom: 24,
              }}
            >
              {/* Navigation Bar */}
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 20,
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                zIndex: 10,
              }}>
                <Pressable
                  onPress={handleBack}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: 'rgba(0,0,0,0.6)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="chevron-back" size={24} color="white" />
                </Pressable>
                
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <Pressable
                    onPress={handleShare}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: 'rgba(0,0,0,0.6)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="share-outline" size={20} color="white" />
                  </Pressable>
                  
                  {isAdmin && (
                    <>
                      <Pressable
                        onPress={() => router.push(`/announcements/edit/${annId}` as any)}
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          backgroundColor: 'rgba(0,0,0,0.6)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="create-outline" size={20} color="white" />
                      </Pressable>
                      
                      <Pressable
                        onPress={handleDelete}
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          backgroundColor: 'rgba(220,38,38,0.8)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="trash-outline" size={20} color="white" />
                      </Pressable>
                    </>
                  )}
                </View>
              </View>
              
              {/* Title and Meta */}
              <Animated.View
                style={{
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                }}
              >
                <Typography
                  variant="headingLg"
                  style={{
                    color: 'white',
                    fontFamily: 'Inter_700Bold',
                    fontSize: 28,
                    marginBottom: 12,
                    textShadowColor: 'rgba(0,0,0,0.7)',
                    textShadowOffset: { width: 0, height: 2 },
                    textShadowRadius: 4,
                  }}
                >
                  {title}
                </Typography>
                
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}>
                    <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.9)" />
                    <Typography
                      variant="bodyXs"
                      style={{
                        color: 'rgba(255,255,255,0.9)',
                        marginLeft: 6,
                        fontFamily: 'Inter_500Medium',
                      }}
                    >
                      {formatRelative(created_at)}
                    </Typography>
                  </View>
                </View>
              </Animated.View>
            </LinearGradient>
          </ImageBackground>
        ) : (
          <LinearGradient
            colors={[colors.primary, colors.primary + 'CC']}
            style={{
              width: '100%',
              height: 300,
              justifyContent: 'flex-end',
              paddingTop: insets.top + 60,
              paddingHorizontal: 20,
              paddingBottom: 24,
            }}
          >
            {/* Navigation Bar */}
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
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
                }}
              >
                <Ionicons name="chevron-back" size={24} color="white" />
              </Pressable>
              
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Pressable
                  onPress={handleShare}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="share-outline" size={20} color="white" />
                </Pressable>
                
                {isAdmin && (
                  <>
                    <Pressable
                      onPress={() => setState(s => ({ ...s, editing: true }))}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: 'rgba(255,255,255,0.2)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="create-outline" size={20} color="white" />
                    </Pressable>
                    
                    <Pressable
                      onPress={handleDelete}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: 'rgba(220,38,38,0.8)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="trash-outline" size={20} color="white" />
                    </Pressable>
                  </>
                )}
              </View>
            </View>
            
            {/* Icon and Title */}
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
                marginBottom: 20,
              }}>
                <Typography style={{ fontSize: 36 }}>📢</Typography>
              </View>
              
              <Typography
                variant="headingLg"
                style={{
                  color: 'white',
                  fontFamily: 'Inter_700Bold',
                  fontSize: 28,
                  textAlign: 'center',
                  marginBottom: 12,
                }}
              >
                {title}
              </Typography>
              
              <View style={{
                backgroundColor: 'rgba(255,255,255,0.2)',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
              }}>
                <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.9)" />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: 'rgba(255,255,255,0.9)',
                    marginLeft: 6,
                    fontFamily: 'Inter_500Medium',
                  }}
                >
                  {formatRelative(created_at)}
                </Typography>
              </View>
            </Animated.View>
          </LinearGradient>
        )}
      </View>

      {/* Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          {/* Tags */}
          {tags && tags.length > 0 && (
            <View style={{
              paddingHorizontal: 20,
              paddingVertical: 20,
            }}>
              <View style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 8,
              }}>
                {tags.map(tag => (
                  <View
                    key={tag}
                    style={{
                      backgroundColor: colors.primary + '15',
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                    }}
                  >
                    <Typography
                      variant="bodyXs"
                      style={{
                        color: colors.primary,
                        fontFamily: 'Inter_600SemiBold',
                        fontSize: 12,
                      }}
                    >
                      {tag}
                    </Typography>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Content Body */}
          <View style={{
            backgroundColor: colors.surfaceElevated,
            marginHorizontal: 20,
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
            <MarkdownRenderer content={body} />
          </View>

          {/* Publication Info */}
          <View style={{
            paddingHorizontal: 20,
            paddingVertical: 24,
          }}>
            <View style={{
              backgroundColor: colors.primary + '10',
              borderRadius: 16,
              padding: 16,
              flexDirection: 'row',
              alignItems: 'center',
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
                <Ionicons name="calendar-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Typography
                  variant="bodySm"
                  style={{
                    color: colors.charcoal,
                    fontFamily: 'Inter_600SemiBold',
                    marginBottom: 2,
                  }}
                >
                  Published
                </Typography>
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.textMuted,
                    fontFamily: 'Inter_500Medium',
                  }}
                >
                  {formatAbsolute(created_at)}
                </Typography>
              </View>
            </View>
          </View>


        </Animated.View>
      </ScrollView>
    </View>
  );
}
