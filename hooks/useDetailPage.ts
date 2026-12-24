import { useState, useEffect, useRef } from 'react';
import { Animated, Alert, Share } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/primitives/Toast';
import { emit, AppEvents } from '@/utils/appEvents';

interface UseDetailPageOptions {
  itemId: string;
  loadItem: (id: string, token?: string) => Promise<any>;
  updateItem?: (id: string, data: any, token: string) => Promise<any>;
  deleteItem?: (id: string, token: string) => Promise<any>;
  shareTitle?: string;
  shareUrl?: string;
  deleteConfirmTitle?: string;
  deleteConfirmMessage?: string;
  eventType?: keyof typeof AppEvents;
  fallbackRoute?: string;
}

export function useDetailPage({
  itemId,
  loadItem,
  updateItem,
  deleteItem,
  shareTitle = "Check this out",
  shareUrl,
  deleteConfirmTitle = "Delete Item",
  deleteConfirmMessage = "Are you sure you want to delete this item? This action cannot be undone.",
  eventType,
  fallbackRoute = '/community',
}: UseDetailPageOptions) {
  const { token, isAdmin, user, isAuthenticated } = useAuth();
  const { show } = useToast();
  const router = useRouter();
  
  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const isAuthor = item && user && item.author_user_id === user.id;
  const canManage = isAdmin || isAuthor;

  useEffect(() => {
    if (!itemId) return;
    loadData();
  }, [itemId, token]);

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

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await loadItem(itemId, token || undefined);
      setItem(data);
    } catch (e) {
      console.warn('Failed to load item:', e);
      show('Failed to load item', 'error');
    } finally {
      setLoading(false);
    }
  };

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

  const handleEdit = () => {
    if (!item) return;
    // This should be implemented by the consuming component
    console.log('Edit functionality should be implemented by consumer');
  };

  const handlePublish = async () => {
    if (!item || !token || !updateItem) return;
    setPublishing(true);
    try {
      const updated = await updateItem(item.id, { status: 'published' }, token);
      setItem(updated);
      if (eventType) emit(eventType);
      show('Item published successfully!', 'success');
    } catch (e) {
      console.warn('Failed to publish:', e);
      show('Failed to publish item', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const confirmDelete = () => {
    if (!item || !token || !deleteItem) return;
    Alert.alert(deleteConfirmTitle, deleteConfirmMessage, [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive', 
        onPress: async () => {
          setDeleting(true);
          try { 
            await deleteItem(item.id, token); 
            if (eventType) emit(eventType);
            show('Item deleted', 'success');
            router.replace(fallbackRoute as any);
          } catch (e) { 
            console.warn('Delete failed:', e);
            show('Failed to delete item', 'error');
          } finally {
            setDeleting(false);
          }
        }
      }
    ]);
  };

  return {
    item,
    loading,
    publishing,
    deleting,
    fadeAnim,
    slideAnim,
    canManage,
    isAuthor,
    isAuthenticated,
    isAdmin,
    handleBack,
    handleShare,
    handleEdit,
    handlePublish,
    confirmDelete,
    refreshData: loadData,
  };
}