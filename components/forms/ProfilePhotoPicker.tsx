import React, { useState } from 'react';
import { View, Image, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Button from '../primitives/Button';
import { Typography } from '../primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { uploadProfilePhoto } from '@/services/profile';
import { useThemeTokens } from '@/contexts/ThemeContext';

export interface ProfilePhotoValue {
  path: string;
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

  async function pick() {
    if (!token) {
      setError('You must be signed in');
      return;
    }
    setError(null);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setError('Media access denied');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: false,
        quality: 0.9,
      });
      if (res.canceled) return;
      const asset = res.assets?.[0];
      if (!asset?.uri) {
        setError('Unable to read selected image');
        return;
      }
      if (asset.fileSize && asset.fileSize > maxSizeMB * 1024 * 1024) {
        setError(`File exceeds ${maxSizeMB}MB limit`);
        return;
      }
      setLoading(true);
      const response = await uploadProfilePhoto(token, {
        uri: asset.uri,
        name: asset.fileName || `profile.${(asset.mimeType || 'image/jpeg').split('/')[1] || 'jpg'}`,
        type: asset.mimeType || 'image/jpeg',
      });
      const path = response.profile.profile_image_path;
      onChange(path ? { path, url: response.profile.profile_image_url } : null);
    } catch (err: any) {
      setError(err?.message || 'Failed to update photo');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="gap-3">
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
          <Image source={{ uri: value.url }} style={{ width: '100%', height: '100%' }} />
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
