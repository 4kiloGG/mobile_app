import React, { useState, useRef } from 'react';
import { View, Image, ActivityIndicator, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Button from '../primitives/Button';
import { Typography } from '../primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { uploadProfilePhoto, getProfilePhotoSignedUrl } from '@/services/profile';
import { useThemeTokens } from '@/contexts/ThemeContext';

export interface ProfilePhotoValue {
  // Path in storage after successful upload; optional so we can display an
  // existing URL without requiring a known storage path.
  path?: string;
  url?: string | null;
}

interface Props {
  value?: ProfilePhotoValue | null;
  onChange: (value: ProfilePhotoValue | null) => void;
  maxSizeMB?: number;
}

export const ProfilePhotoPicker: React.FC<Props> = ({ value, onChange, maxSizeMB = 4 }) => {
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null) as React.MutableRefObject<HTMLInputElement | null>;

  // Web fallback: handle file input
  const handleWebFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`File exceeds ${maxSizeMB}MB limit`);
      return;
    }

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    setLoading(true);
    setImageError(false);
    const previousValue = value;

    // Create preview URL
    const previewUrl = URL.createObjectURL(file);
    onChange({ url: previewUrl });

    // Process the file
    (async () => {
      try {
        const response = await uploadProfilePhoto(token!, {
          uri: previewUrl,
          name: file.name,
          type: file.type,
        });

        const path = response.profile.profile_image_path;
        const url = response.profile.profile_image_url
          ? `${response.profile.profile_image_url}?v=${Date.now()}`
          : undefined;

        if (path && url) {
          console.log('Profile photo uploaded successfully. Public URL:', url);
          try {
            const signedResponse = await getProfilePhotoSignedUrl(token!, 3600);
            if (signedResponse.url) {
              console.log('✅ Using signed URL (more reliable):', signedResponse.url);
              onChange({ path, url: signedResponse.url });
            } else {
              onChange({ path, url });
            }
          } catch (signedErr: any) {
            console.warn('Failed to get signed URL, using public URL:', signedErr?.message || signedErr);
            onChange({ path, url });
          }
        } else {
          onChange(path ? { path, url: path } : (previousValue ?? null));
        }
      } catch (uploadErr: any) {
        onChange(previousValue ?? null);
        setError(uploadErr?.message || 'Failed to update photo');
      } finally {
        setLoading(false);
        // Clean up preview URL
        URL.revokeObjectURL(previewUrl);
        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    })();
  };

  async function pick() {
    console.log('📸 ProfilePhotoPicker: pick() called', { platform: Platform.OS });
    if (!token) {
      setError('You must be signed in');
      return;
    }
    setError(null);

    // Web fallback: use file input
    if (Platform.OS === 'web') {
      console.log('🌐 Web platform detected, using file input fallback');
      if (fileInputRef.current) {
        fileInputRef.current.click();
      }
      return;
    }

    try {
      console.log('📸 Requesting media library permissions...');
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        console.warn('❌ Media access denied');
        setError('Media access denied');
        return;
      }
      console.log('✅ Permission granted, opening image picker...');
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: false,
        allowsEditing: true, // let user crop
        aspect: [1, 1],     // enforce square avatar
        quality: 0.8,       // compress a bit to save bandwidth
      });
      console.log('📸 Image picker result:', { canceled: res.canceled, assetCount: res.assets?.length });
      if (res.canceled) {
        console.log('User canceled image selection');
        return;
      }
      const asset = res.assets?.[0];
      if (!asset?.uri) {
        console.error('No asset URI in result');
        setError('Unable to read selected image');
        return;
      }
      console.log('✅ Image selected:', { uri: asset.uri.substring(0, 50) + '...', fileName: asset.fileName, fileSize: asset.fileSize });
      if (asset.fileSize && asset.fileSize > maxSizeMB * 1024 * 1024) {
        setError(`File exceeds ${maxSizeMB}MB limit`);
        return;
      }
      setLoading(true);
      setImageError(false); // Reset error state for new upload
      // Store previous value to revert on error
      const previousValue = value;
      // Show preview immediately while uploading
      onChange({ url: asset.uri });

      try {
        const response = await uploadProfilePhoto(token, {
          uri: asset.uri,
          name: asset.fileName || `profile.${(asset.mimeType || 'image/jpeg').split('/')[1] || 'jpg'}`,
          type: asset.mimeType || 'image/jpeg',
        });

        const path = response.profile.profile_image_path;
        const url = response.profile.profile_image_url
          ? `${response.profile.profile_image_url}?v=${Date.now()}` // cache-bust so new image shows immediately
          : undefined;

        // Update with the final URL from server
        if (path && url) {
          console.log('Profile photo uploaded successfully. Public URL:', url);
          // Try to get signed URL immediately and use it (public URLs often fail if bucket isn't public)
          // This ensures the image loads even if the bucket isn't configured as public
          try {
            const signedResponse = await getProfilePhotoSignedUrl(token, 3600);
            if (signedResponse.url) {
              console.log('✅ Using signed URL (more reliable):', signedResponse.url);
              onChange({ path, url: signedResponse.url });
            } else {
              console.warn('Signed URL response missing URL, falling back to public URL');
              onChange({ path, url });
            }
          } catch (signedErr: any) {
            console.warn('Failed to get signed URL, using public URL:', signedErr?.message || signedErr);
            // Fallback to public URL if signed URL fails
            onChange({ path, url });
          }
        } else {
          // If server didn't return URL, try to construct it or use path
          console.warn('Profile photo upload response missing URL:', { path, profile: response.profile });
          onChange(path ? { path, url: path } : (previousValue ?? null));
        }
      } catch (uploadErr: any) {
        // Revert to previous value on error
        onChange(previousValue ?? null);
        throw uploadErr;
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to update photo');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="gap-3">
      {/* Hidden file input for web */}
      {Platform.OS === 'web' && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleWebFileInput}
        />
      )}
      <View
        style={{
          width: 120,
          height: 120,
          borderRadius: 60,
          alignSelf: 'center',
          backgroundColor: colors.surfaceAlt,
          overflow: 'hidden',
        }}
      >
        {value?.url ? (
          <Image
            source={{ uri: value.url }}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
            onError={async (e) => {
              console.warn('Failed to load profile image:', value.url, e.nativeEvent.error);
              // If it's a local preview (blob/data URI), don't try signed URL
              const currentUrl = value?.url;
              if (!currentUrl || currentUrl.startsWith('data:') || currentUrl.startsWith('blob:')) {
                return;
              }

              // Try to get signed URL as fallback if public URL fails
              // Only try once per image (imageError flag prevents infinite loops)
              if (!imageError && token) {
                setImageError(true);
                try {
                  console.log('Attempting to fetch signed URL as fallback...');
                  const signedResponse = await getProfilePhotoSignedUrl(token, 3600);
                  if (signedResponse.url) {
                    console.log('✅ Using signed URL as fallback:', signedResponse.url);
                    onChange({ ...value, url: signedResponse.url });
                    setError(null);
                    return;
                  } else {
                    console.warn('Signed URL response missing URL field');
                  }
                } catch (signedErr: any) {
                  console.error('❌ Failed to get signed URL:', signedErr?.message || signedErr);
                }
              } else {
                console.log('Skipping signed URL fetch:', { imageError, hasToken: !!token });
              }

              // Only show error if we've already tried signed URL or don't have token/path
              if (imageError || !token) {
                setError('Image failed to load. Please check bucket permissions.');
              }
            }}
            onLoad={() => {
              // Clear any previous errors when image loads successfully
              setError(null);
              setImageError(false);
            }}
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <Typography variant="bodySmMuted">No photo</Typography>
          </View>
        )}
      </View>
      {error && (
        <Typography variant="bodySmMuted" className="text-red-600 text-center">
          {error}
        </Typography>
      )}
      <Button
        title={value?.url ? 'Replace Photo' : 'Add Photo'}
        onPress={pick}
        loading={loading}
        variant="outline"
      />
      {loading && <ActivityIndicator />}
    </View>
  );
};

export default ProfilePhotoPicker;
