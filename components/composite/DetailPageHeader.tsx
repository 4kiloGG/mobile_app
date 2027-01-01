import React from 'react';
import { View, Pressable, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { ForumPost } from '@/schemas/forum/post';
import type { BlogPost } from '@/schemas/blog/post';

interface DetailPageHeaderProps {
  post?: ForumPost | BlogPost;
  gradient: [string, string];
  heroImageUrl?: string;
  onBack: () => void;
  onShare: () => void;
  canManage?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
  children?: React.ReactNode;
}

export function DetailPageHeader({
  gradient,
  heroImageUrl,
  onBack,
  onShare,
  canManage = false,
  onEdit,
  onDelete,
  deleting = false,
  children,
}: DetailPageHeaderProps) {
  const { colors } = useThemeTokens();
  const insets = useSafeAreaInsets();

  const ActionButtons = () => (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Share"
        onPress={onShare}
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
      
      {canManage && (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="Edit"
            onPress={onEdit}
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
          
          <Pressable accessibilityRole="button" accessibilityLabel="Delete"
            onPress={onDelete}
            disabled={deleting}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: deleting ? 'rgba(255,0,0,0.3)' : 'rgba(255,0,0,0.6)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="trash-outline" size={20} color="white" />
          </Pressable>
        </>
      )}
    </View>
  );

  if (heroImageUrl) {
    return (
      <View style={{ position: 'relative' }}>
        <View>
          <Image 
            source={{ uri: heroImageUrl }} 
            style={{ 
              width: '100%', 
              height: 300,
              backgroundColor: colors.surfaceAlt 
            }} 
          />
          {/* Gradient Overlay */}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.7)']}
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: 150,
            }}
          />
        </View>

        {/* Navigation Overlay */}
        <View style={{
          position: 'absolute',
          top: insets.top + 16,
          left: 0,
          right: 0,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          zIndex: 10,
        }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back"
            onPress={onBack}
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
          
          <ActionButtons />
        </View>
        
        {children}
      </View>
    );
  }

  return (
    <LinearGradient
      colors={gradient}
      style={{
        paddingTop: insets.top + 16,
        paddingHorizontal: 20,
        paddingBottom: 24,
      }}
    >
      {/* Navigation */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
      }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back"
          onPress={onBack}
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
            onPress={onShare}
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
          
          {canManage && (
            <>
              <Pressable accessibilityRole="button" accessibilityLabel="Edit"
                onPress={onEdit}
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
                disabled={deleting}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: deleting ? 'rgba(255,0,0,0.3)' : 'rgba(255,0,0,0.6)',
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

      {children}
    </LinearGradient>
  );
}