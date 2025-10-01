import React, { useEffect, useState, useCallback } from 'react';
import { View, FlatList, RefreshControl, ActivityIndicator, Pressable } from 'react-native';
import AnimatedFloatingButton from '@/components/primitives/AnimatedFloatingButton';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';
import { Typography } from '@/components/primitives/Typography';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import EnhancedAnnouncementCard from '@/components/cards/EnhancedAnnouncementCard';
import { listAnnouncements, AnnouncementSummary, announcementsEvents } from '@/services/announcements/announcements';
import { useAuth } from '@/contexts/AuthContext';

interface State { items: AnnouncementSummary[]; loading: boolean; refreshing: boolean; error: string | null; nextCursor: string | null; loadingMore: boolean; }

export default function AnnouncementsScreen() {
  const router = useRouter();
  const { colors, mode } = useThemeTokens();
  const [state, setState] = useState<State>({ items: [], loading: true, refreshing: false, error: null, nextCursor: null, loadingMore: false });
  const { user } = useAuth();

  const fetchData = useCallback(async (cursor?: string, append = false) => {
    try {
      if (!append) setState(s => ({ ...s, loading: !s.refreshing && !cursor, error: null }));
      if (append) setState(s => ({ ...s, loadingMore: true }));
      const res = await listAnnouncements({ limit: 20, cursor });
      setState(s => ({ ...s, loading: false, loadingMore: false, refreshing: false, error: null, items: append ? [...s.items, ...res.items] : res.items, nextCursor: res.next_cursor || null }));
    } catch (e: any) {
      setState(s => ({ ...s, loading: false, loadingMore: false, refreshing: false, error: e?.message || 'Failed to load' }));
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    const onUpdated = (ann: any) => setState(s => ({ ...s, items: s.items.map(i => i.id === ann.id ? { ...i, title: ann.title, tags: ann.tags, image_path: ann.image_path, image_alt: ann.image_alt, created_at: ann.created_at } : i) }));
    const onDeleted = (id: string) => setState(s => ({ ...s, items: s.items.filter(i => i.id !== id) }));
    announcementsEvents.on('updated', onUpdated); announcementsEvents.on('deleted', onDeleted);
    return () => { announcementsEvents.off('updated', onUpdated); announcementsEvents.off('deleted', onDeleted); };
  }, []);

  const onRefresh = useCallback(() => { setState(s => ({ ...s, refreshing: true })); fetchData(); }, [fetchData]);
  const loadMore = () => { if (!state.nextCursor || state.loadingMore) return; fetchData(state.nextCursor, true); };

  const hero = state.items[0];

  const renderItem = ({ item, index }: { item: AnnouncementSummary; index: number }) => {
    if (index === 0) {
      // First item shown as hero; skip duplicate
      return null;
    }
    return (
      <EnhancedAnnouncementCard
        title={item.title}
        created_at={item.created_at}
        image_url={item.image_url || undefined}
        image_path={item.image_path || undefined}
        image_alt={item.image_alt || undefined}
        tags={item.tags || undefined}
        onPress={() => router.push({ pathname: '/announcements/[id]', params: { id: item.id } })}
      />
    );
  };

  return (
    <>
    <FlatList
      style={{ flex: 1, backgroundColor: colors.bg }}
      data={state.items}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={state.refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={
        <View>
          {/* Header */}
          <LinearGradient
            colors={[colors.primary + '20', colors.primary + '05']}
            style={{
              paddingHorizontal: 20,
              paddingVertical: 24,
              marginBottom: 20,
            }}
          >
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <View style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 16,
                }}>
                  <Typography style={{ fontSize: 20 }}>📢</Typography>
                </View>
                <View style={{ flex: 1 }}>
                  <Typography
                    variant="headingLg"
                    style={{
                      color: colors.charcoal,
                      fontFamily: 'Inter_700Bold',
                      fontSize: 28,
                    }}
                  >
                    Announcements
                  </Typography>
                  <Typography
                    variant="bodyXs"
                    style={{
                      color: colors.textMuted,
                      fontFamily: 'Inter_500Medium',
                      marginTop: 2,
                    }}
                  >
                    Stay updated with the latest news
                  </Typography>
                </View>
              </View>
              

            </View>
          </LinearGradient>

          {/* Featured Announcement */}
          {hero && (
            <View style={{ marginBottom: 24, paddingHorizontal: 20 }}>
              <EnhancedAnnouncementCard
                title={hero.title}
                created_at={hero.created_at}
                image_url={hero.image_url || undefined}
                image_path={hero.image_path || undefined}
                image_alt={hero.image_alt || undefined}
                tags={hero.tags || undefined}
                featured={true}
                onPress={() => router.push({ pathname: '/announcements/[id]', params: { id: hero.id } })}
              />
            </View>
          )}

          {/* Section Divider */}
          {hero && state.items.length > 1 && (
            <View style={{
              paddingHorizontal: 20,
              marginBottom: 16,
            }}>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
              }}>
                <View style={{
                  flex: 1,
                  height: 1,
                  backgroundColor: colors.borderSubtle,
                }} />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.textMuted,
                    marginHorizontal: 16,
                    fontFamily: 'Inter_500Medium',
                  }}
                >
                  More Announcements
                </Typography>
                <View style={{
                  flex: 1,
                  height: 1,
                  backgroundColor: colors.borderSubtle,
                }} />
              </View>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        state.loading && state.items.length === 0 ? (
          <View>
            {/* Loading skeletons */}
            {[0, 1, 2].map(i => (
              <EnhancedAnnouncementCard
                key={i}
                title=""
                created_at=""
                loading={true}
                onPress={() => {}}
              />
            ))}
          </View>
        ) : (
          <View style={{
            backgroundColor: colors.surfaceElevated,
            borderRadius: 20,
            margin: 20,
            padding: 32,
            alignItems: 'center',
            borderWidth: 2,
            borderColor: colors.primary + '40',
            borderStyle: 'dashed',
          }}>
            <View style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: colors.primary + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}>
              <Typography style={{ fontSize: 32 }}>📢</Typography>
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
              No Announcements Yet
            </Typography>
            <Typography
              variant="bodySmMuted"
              style={{
                color: colors.textMuted,
                textAlign: 'center',
                lineHeight: 20,
              }}
            >
              Stay tuned for important updates and news!
            </Typography>
          </View>
        )
      }
      ListFooterComponent={
        <View style={{ paddingVertical: 24, paddingHorizontal: 20 }}>
          {state.error && !state.loading && (
            <Pressable
              onPress={() => fetchData()}
              style={{
                backgroundColor: colors.surfaceElevated,
                borderRadius: 12,
                padding: 16,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#ef4444',
                alignItems: 'center',
              }}
            >
              <Typography style={{ color: '#ef4444', fontFamily: 'Inter_500Medium' }}>
                Error: {state.error} (tap to retry)
              </Typography>
            </Pressable>
          )}
          
          {state.loadingMore && (
            <View style={{ alignItems: 'center', paddingVertical: 16 }}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          )}
          
          {!state.loadingMore && state.nextCursor && (
            <Pressable
              onPress={loadMore}
              style={{
                backgroundColor: colors.surfaceElevated,
                borderRadius: 12,
                padding: 16,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: colors.primary + '40',
              }}
            >
              <Typography
                style={{
                  color: colors.primary,
                  fontFamily: 'Inter_600SemiBold',
                }}
              >
                Load More Announcements
              </Typography>
            </Pressable>
          )}
        </View>
      }
      contentContainerStyle={{ paddingBottom: 100 }}
    />
    
    {/* Animated Floating Action Button for Admin */}
    {user?.role === 'admin' && (
      <AnimatedFloatingButton
        onPress={() => router.push('/announcements/create')}
        icon="add"
        colors={colors}
      />
    )}
    </>
  );
}
