import { useToast } from '@/components/primitives/Toast';
import React, { useEffect, useState, useRef } from 'react';
import { ScrollView, View, Pressable, Alert, ActivityIndicator, Animated, Share } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Typography } from '@/components/primitives/Typography';
import { Skeleton } from '@/components/primitives/Skeleton';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { eventGradient as gradientFor } from '@/utils/event-colors';
import EventEditor from '@/components/composite/EventEditor';
import { updateEvent, deleteEvent } from '@/services/events/eventsAdmin';
import { emitEventUpdated, emitEventDeleted } from '@/services/events/eventsLive';
import { formatEventStatus } from '@/utils/relative-time';
import { formatEventTime } from '@/utils/datetime';
import QRCodeGenerator from '@/components/QRCodeGenerator';
import ManualAttendanceForm from '@/components/ManualAttendanceForm';
import EventStaffAttendanceSection from '@/components/composite/events/EventStaffAttendanceSection';
import AttendedBadge from '@/components/composite/events/AttendedBadge';
import { useEvent } from '@/hooks/useEvent';
import { eventKeys } from '@/services/cache/keys-events';
import { invalidateEventDeleteInClient, invalidateEventsInClient } from '@/services/cache/invalidate-events';
import { isEventStaff } from '@/utils/attendance-permissions';
import { errorMessage } from '@/utils/error-message';
import { canShowEventQr } from '@/utils/staff-access';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  const queryClient = useQueryClient();
  
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showQRGenerator, setShowQRGenerator] = useState(false);
  const [showManualAttendance, setShowManualAttendance] = useState(false);

  const eventQuery = useEvent(id ? String(id) : null);
  const eventData = eventQuery.data ?? null;
  const loading = eventQuery.isLoading;
  const error = eventQuery.error ? errorMessage(eventQuery.error, 'Failed to load event') : null;

  const isAdmin = user?.role === 'admin';
  const showStaffAttendance = isEventStaff(user?.role);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    if (!eventData) return;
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
  }, [eventData?.id, fadeAnim, slideAnim]);

  const handleBack = () => {
    try {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace({ pathname: '/(main)/events' } as any);
      }
    } catch {
      router.replace({ pathname: '/(main)/events' } as any);
    }
  };

  const handleShare = async () => {
    if (!eventData) return;
    try {
      const eventDate = new Date(eventData.starts_at).toLocaleDateString();
      const eventTime = new Date(eventData.starts_at).toLocaleTimeString();
      const message = `${eventData.title}\n\n📅 ${eventDate} at ${eventTime}${eventData.location ? `\n📍 ${eventData.location}` : ''}${eventData.description ? `\n\n${eventData.description}` : ''}`;
      
      await Share.share({
        message,
        title: eventData.title,
      });
    } catch (error) {
      console.log('Error sharing:', error);
    }
  };

  async function onUpdate(patch: any) {
    if (!token || !id) throw new Error('Not authenticated');
    const updated = await updateEvent(id, patch, token);
    queryClient.setQueryData(eventKeys.detail(String(id)), updated);
    invalidateEventsInClient(queryClient);
    emitEventUpdated(updated as any);
    show('Event updated', 'success');
    setEditing(false);
  }

  async function onDelete() {
    if (!token || !id) return;
    
    Alert.alert(
      'Delete Event', 
      'Are you sure you want to delete this event? This action cannot be undone.', 
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive', 
          onPress: async () => {
            setDeleting(true);
            try { 
              await deleteEvent(id, token);
              invalidateEventDeleteInClient(id, queryClient);
              emitEventDeleted(id);
              show('Event deleted', 'success');
              router.replace({ pathname: '/(main)/events' } as any);
            } catch (e) { 
              console.warn('Delete failed', e);
              show('Delete failed', 'error');
            } finally {
              setDeleting(false);
            }
          }
        }
      ]
    );
  }

  // Get consistent gradient color based on event title
  const eventGradient = gradientFor(eventData?.title ?? '');

  // Loading State
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {/* Header Skeleton */}
        <LinearGradient
          colors={[colors.primary + '40', colors.primary + '20']}
          style={{
            paddingTop: insets.top + 16,
            paddingHorizontal: 20,
            paddingBottom: 24,
            height: 280,
            justifyContent: 'flex-end',
          }}
        >
          <Skeleton width={100} height={20} className="rounded mb-4" />
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 16,
          }}>
            <Skeleton width={80} height={80} className="rounded-2xl mr-4" />
            <View style={{ flex: 1 }}>
              <Skeleton width="90%" height={24} className="rounded mb-2" />
              <Skeleton width="60%" height={16} className="rounded" />
            </View>
          </View>
        </LinearGradient>
        
        {/* Content Skeleton */}
        <View style={{ padding: 20 }}>
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
            <Skeleton width="48%" height={80} className="rounded-2xl" />
            <Skeleton width="48%" height={80} className="rounded-2xl" />
          </View>
          <Skeleton width="100%" height={20} className="rounded mb-3" />
          <Skeleton width="100%" height={20} className="rounded mb-3" />
          <Skeleton width="80%" height={20} className="rounded" />
        </View>
      </View>
    );
  }

  // Error State
  if (error) {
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
            Failed to Load Event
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
            {error}
          </Typography>
          <Pressable
            onPress={() => void eventQuery.refetch()}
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
  if (!eventData && !loading) {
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
          <Typography style={{ fontSize: 64, marginBottom: 16 }}>📅</Typography>
          <Typography
            variant="headingSm"
            style={{
              color: colors.charcoal,
              textAlign: 'center',
              marginBottom: 8,
              fontFamily: 'Inter_600SemiBold',
            }}
          >
            Event Not Found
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
            This event may have been removed or doesn't exist.
          </Typography>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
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

  // Editing State
  if (editing && eventData) {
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
              onPress={() => setEditing(false)}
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
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        >
          <EventEditor
            initial={{ ...eventData, description: eventData.description || '' }}
            onSubmit={onUpdate}
            submitLabel="Update Event"
            onCancel={() => setEditing(false)}
          />
        </ScrollView>
      </View>
    );
  }

  // Main Content
  if (!eventData) return null;

  const eventDate = new Date(eventData.starts_at);
  const day = eventDate.getDate().toString().padStart(2, '0');
  const month = eventDate.toLocaleString('default', { month: 'short' });
  const year = eventDate.getFullYear();
  const time = eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header with Gradient */}
      <LinearGradient
        colors={eventGradient}
        style={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 24,
          justifyContent: 'flex-end',
          minHeight: 280,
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
            }}
          >
            <Ionicons name="chevron-back" size={24} color="white" />
          </Pressable>
          
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Share"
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
            
            {canShowEventQr(user?.role) ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Show check-in QR code"
                onPress={() => setShowQRGenerator(true)}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(34,197,94,0.8)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="qr-code-outline" size={20} color="white" />
              </Pressable>
            ) : null}

            {showStaffAttendance ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mark attendance by hand"
                onPress={() => setShowManualAttendance(true)}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(59,130,246,0.8)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="people-outline" size={20} color="white" />
              </Pressable>
            ) : null}

            {isAdmin && (
              <>
                <Pressable accessibilityRole="button" accessibilityLabel="Edit"
                  onPress={() => router.push({ pathname: '/(main)/events/edit/[id]', params: { id: String(id) } } as any)}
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
                
                <Pressable accessibilityRole="button" accessibilityLabel="Delete"
                  onPress={onDelete}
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
        
        {/* Event Info */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          {/* Date Badge */}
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
                color: eventGradient[0],
                fontSize: 24,
                fontFamily: 'Inter_700Bold',
                marginBottom: 2,
              }}
            >
              {day}
            </Typography>
            <Typography
              style={{
                color: eventGradient[0],
                fontSize: 12,
                fontFamily: 'Inter_600SemiBold',
                textTransform: 'uppercase',
              }}
            >
              {month}
            </Typography>
          </View>

          {/* Title and Time */}
          <View style={{ flex: 1 }}>
            <Typography
              variant="headingSm"
              style={{
                color: 'white',
                fontFamily: 'Inter_700Bold',
                fontSize: 24,
                lineHeight: 32,
                marginBottom: 8,
                textShadowColor: 'rgba(0,0,0,0.3)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 3,
              }}
            >
              {eventData.title}
            </Typography>
            
            <View style={{
              backgroundColor: 'rgba(255,255,255,0.2)',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
              flexDirection: 'row',
              alignItems: 'center',
              alignSelf: 'flex-start',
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
                {time} • {formatEventStatus(eventData.starts_at, eventData.ends_at)}
              </Typography>
            </View>
          </View>
        </Animated.View>
      </LinearGradient>

      {/* Content */}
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
          }}
        >
          {/* Quick Info Cards */}
          <View style={{
            paddingHorizontal: 20,
            paddingVertical: 24,
          }}>
            <View style={{
              flexDirection: 'row',
              gap: 12,
            }}>
              {/* Date Card */}
              <View style={{
                flex: 1,
                backgroundColor: colors.surfaceElevated,
                borderRadius: 16,
                padding: 16,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: colors.borderSubtle,
              }}>
                <Ionicons name="calendar-outline" size={24} color={eventGradient[0]} style={{ marginBottom: 8 }} />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.textMuted,
                    fontFamily: 'Inter_500Medium',
                    marginBottom: 4,
                  }}
                >
                  Date
                </Typography>
                <Typography
                  variant="bodySm"
                  style={{
                    color: colors.charcoal,
                    fontFamily: 'Inter_600SemiBold',
                    textAlign: 'center',
                  }}
                >
                  {month} {day}, {year}
                </Typography>
              </View>

              {/* Location Card */}
              {eventData.location && (
                <View style={{
                  flex: 1,
                  backgroundColor: colors.surfaceElevated,
                  borderRadius: 16,
                  padding: 16,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: colors.borderSubtle,
                }}>
                  <Ionicons name="location-outline" size={24} color={eventGradient[0]} style={{ marginBottom: 8 }} />
                  <Typography
                    variant="bodyXs"
                    style={{
                      color: colors.textMuted,
                      fontFamily: 'Inter_500Medium',
                      marginBottom: 4,
                    }}
                  >
                    Location
                  </Typography>
                  <Typography
                    variant="bodySm"
                    style={{
                      color: colors.charcoal,
                      fontFamily: 'Inter_600SemiBold',
                      textAlign: 'center',
                    }}
                    numberOfLines={2}
                  >
                    {eventData.location}
                  </Typography>
                </View>
              )}
            </View>
          </View>

          {/* Attended flag from the API */}
          {eventData.attended ? (
            <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
              <AttendedBadge />
            </View>
          ) : null}

          {/* Description */}
          {eventData.description && (
            <View style={{
              paddingHorizontal: 20,
              marginBottom: 24,
            }}>
              <Typography
                variant="headingSm"
                style={{
                  color: colors.charcoal,
                  fontFamily: 'Inter_700Bold',
                  marginBottom: 16,
                }}
              >
                About This Event
              </Typography>
              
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
                <MarkdownRenderer content={eventData.description} />
              </View>
            </View>
          )}

          {/* Event Details */}
          <View style={{
            paddingHorizontal: 20,
            marginBottom: 24,
          }}>
            <View style={{
              backgroundColor: eventGradient[0] + '10',
              borderRadius: 16,
              padding: 16,
              flexDirection: 'row',
              alignItems: 'center',
            }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: eventGradient[0] + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <Ionicons name="time-outline" size={20} color={eventGradient[0]} />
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
                  Event Time
                </Typography>
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.textMuted,
                    fontFamily: 'Inter_500Medium',
                  }}
                >
                  {formatEventTime(eventData.starts_at, eventData.ends_at)}
                </Typography>
              </View>
            </View>
          </View>

          {/* Staff: event attendees and undoable check-in records */}
          {showStaffAttendance ? <EventStaffAttendanceSection eventId={eventData.id} /> : null}

        </Animated.View>
      </ScrollView>
      
      {/* QR Code Generator Modal */}
      {eventData && token && (
        <QRCodeGenerator
          visible={showQRGenerator}
          onClose={() => setShowQRGenerator(false)}
          targetType="event"
          targetId={eventData.id}
          targetTitle={eventData.title}
          token={token}
        />
      )}

      {/* Manual Attendance Form */}
      {token && (
        <ManualAttendanceForm
          visible={showManualAttendance}
          onClose={() => setShowManualAttendance(false)}
          token={token}
          forcedTarget={eventData ? { type: 'event', id: eventData.id, title: eventData.title } : undefined}
        />
      )}
    </View>
  );
}
