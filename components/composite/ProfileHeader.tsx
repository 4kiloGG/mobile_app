import React, { useState } from 'react';
import { View, Image, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Button from '@/components/primitives/Button';
import { useAuth } from '@/contexts/AuthContext';
import { getProfilePhotoSignedUrl } from '@/services/profile';

interface Props {
  title: string; // Prefer full name; fallback to email
  subtitle?: string | null; // email or role
  imageUrl?: string | null;
  size?: number; // avatar diameter
  onEdit?: () => void;
}

function getInitials(title: string) {
  const parts = title.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const ProfileHeader: React.FC<Props> = ({ title, subtitle, imageUrl, size = 72, onEdit }) => {
  const { colors, mode } = useThemeTokens();
  const { token } = useAuth();
  const router = useRouter();
  const diameter = size;
  const radius = diameter / 2;
  const initials = getInitials(title || subtitle || '');
  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(imageUrl || null);
  const [imageError, setImageError] = useState(false);

  // Update current URL when prop changes
  React.useEffect(() => {
    setCurrentImageUrl(imageUrl || null);
    setImageError(false);
  }, [imageUrl]);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel="Profile photo"
        onPress={onEdit || (() => router.push('/(main)/more/settings/profile' as any))}
        style={{
          width: diameter,
          height: diameter,
          borderRadius: radius,
          overflow: 'hidden',
          backgroundColor: mode === 'dark' ? colors.surfaceDepth : colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: colors.borderSubtle,
        }}
      >
        {currentImageUrl ? (
          <Image
            source={{ uri: currentImageUrl }}
            style={{ width: diameter, height: diameter }}
            resizeMode="cover"
            onError={async () => {
              // Try signed URL as fallback if public URL fails
              if (!imageError && token && imageUrl) {
                setImageError(true);
                try {
                  const signedResponse = await getProfilePhotoSignedUrl(token, 3600);
                  if (signedResponse.url) {
                    setCurrentImageUrl(signedResponse.url);
                  }
                } catch (err) {
                  console.warn('Failed to get signed URL for profile image:', err);
                }
              }
            }}
            onLoad={() => {
              setImageError(false);
            }}
          />
        ) : (
          <Typography variant="headingLg" style={{ color: colors.textMuted }}>
            {initials}
          </Typography>
        )}
      </Pressable>
      <View style={{ flex: 1 }}>
        <Typography variant="headingSm" className="font-inter-semibold">
          {title}
        </Typography>
        {!!subtitle && (
          <Typography variant="bodySmMuted" style={{ marginTop: 2 }}>
            {subtitle}
          </Typography>
        )}
      </View>
      <Button
        title="Edit"
        size="sm"
        variant="outline"
        onPress={onEdit || (() => router.push('/(main)/more/settings/profile' as any))}
      />
    </View>
  );
};

export default ProfileHeader;
