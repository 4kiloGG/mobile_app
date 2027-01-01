import { useEffect, useRef } from 'react';
import { Animated, Share } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryKey } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/primitives/Toast';
import { useConfirmDelete } from '@/hooks/useConfirmDelete';
import { errorMessage } from '@/utils/error-message';

interface DetailItem {
  id: string;
  title: string;
  author_user_id: string;
}

interface UseDetailPageOptions<T extends DetailItem> {
  itemId: string;
  queryKey: QueryKey;
  /** The lists that show this item: reloaded after a publish or a delete. */
  listKey: QueryKey;
  loadItem: (id: string, token?: string) => Promise<T>;
  updateItem?: (id: string, data: { status: 'published' }, token: string) => Promise<T>;
  deleteItem: (id: string, token: string) => Promise<unknown>;
  shareTitle?: string;
  shareUrl?: string;
  deleteConfirmTitle?: string;
  deleteConfirmMessage?: string;
  fallbackRoute?: string;
}

export function useDetailPage<T extends DetailItem>({
  itemId,
  queryKey,
  listKey,
  loadItem,
  updateItem,
  deleteItem,
  shareTitle = "Check this out",
  shareUrl,
  deleteConfirmTitle = "Delete Item",
  deleteConfirmMessage = "Are you sure you want to delete this item? This action cannot be undone.",
  fallbackRoute = '/community',
}: UseDetailPageOptions<T>) {
  const { token, isAdmin, user, isAuthenticated } = useAuth();
  const { show } = useToast();
  const router = useRouter();
  const client = useQueryClient();

  const query = useQuery({
    queryKey,
    queryFn: () => loadItem(itemId, token || undefined),
    enabled: Boolean(itemId),
  });
  const item = query.data ?? null;

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const isAuthor = item && user && item.author_user_id === user.id;
  const canManage = isAdmin || isAuthor;

  useEffect(() => {
    if (item) {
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
    }
  }, [item]);

  const handleBack = () => {
    try {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace(fallbackRoute as any);
      }
    } catch {
      router.replace(fallbackRoute as any);
    }
  };

  const handleShare = async () => {
    if (!item) return;
    try {
      await Share.share({
        title: shareTitle,
        message: `${shareTitle}: ${item.title}`,
        url: shareUrl || `https://yourapp.com/item/${item.id}`,
      });
    } catch (error) {
      console.warn('Share failed:', error);
    }
  };

  const publish = useMutation({
    mutationFn: () => updateItem!(item!.id, { status: 'published' }, token!),
    onSuccess: updated => {
      client.setQueryData(queryKey, updated);
      void client.invalidateQueries({ queryKey: listKey });
      show('Item published successfully!', 'success');
    },
    onError: error => show(errorMessage(error, 'Failed to publish item'), 'error'),
  });

  const handlePublish = () => {
    if (item && token && updateItem) publish.mutate();
  };

  const { confirmDelete, deleting } = useConfirmDelete({
    title: deleteConfirmTitle,
    message: deleteConfirmMessage,
    remove: () => deleteItem(item!.id, token!),
    listKey,
    onDeleted: () => router.replace(fallbackRoute as any),
  });

  return {
    item,
    loading: query.isLoading,
    /** Null when the item doesn't exist: that is an answer, not a failure. */
    error: query.error && (query.error as { status?: number }).status !== 404
      ? errorMessage(query.error, 'Failed to load.')
      : null,
    publishing: publish.isPending,
    deleting,
    fadeAnim,
    slideAnim,
    canManage,
    isAuthor,
    isAuthenticated,
    isAdmin,
    handleBack,
    handleShare,
    handlePublish,
    confirmDelete,
  };
}
