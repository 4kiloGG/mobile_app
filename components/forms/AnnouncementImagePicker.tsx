// @deprecated Replaced by generic MediaImagePicker (remove after migration)
import React, { useState } from 'react';
import { View, Image, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Typography } from '../primitives/Typography';
import Button from '../primitives/Button';
import { useAuth } from '../../contexts/AuthContext';

interface Props {
  value?: { path: string; url: string; alt?: string | null } | null;
  onChange: (v: { path: string; url: string; alt?: string | null } | null) => void;
}

export const AnnouncementImagePicker: React.FC<Props> = ({ value, onChange }) => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick() {
    setError(null);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { setError('Permission denied'); return; }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images, // fallback for current installed version
        quality: 0.85,
        allowsMultipleSelection: false,
      });
      if (res.canceled) return;
      const asset = res.assets[0];
      if (!asset?.uri) {
        setError('No asset URI'); return;
      }
      setLoading(true);
      const form = new FormData();
      form.append('file', {
        uri: asset.uri,
        name: asset.fileName || `upload.${(asset.mimeType || 'image/jpeg').split('/')[1] || 'jpg'}`,
        type: asset.mimeType || 'image/jpeg',
      } as any);

      const base = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '') || 'https://backend-service-0duc.onrender.com';
      const url = `${base}/media/upload`;
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`; // required (admin protected)

      let uploadRes: Response;
      try {
        uploadRes = await fetch(url, { method: 'POST', body: form, headers });
      } catch (networkErr: any) {
        console.warn('upload network error', networkErr);
        throw new Error('Network error during upload');
      }
      let data: any = null;
      try { data = await uploadRes.json(); } catch {}
      if (!uploadRes.ok) {
        console.warn('upload failed status', uploadRes.status, data);
        throw new Error(data?.error?.message || `Upload failed (${uploadRes.status})`);
      }
      if (!data?.path || !data?.url) {
        console.warn('upload response missing path/url', data);
        throw new Error('Upload response incomplete');
      }
      onChange({ path: data.path, url: data.url, alt: value?.alt });
    } catch (e: any) {
      setError(e.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="gap-2">
      {value?.url ? (
        <Image source={{ uri: value.url }} style={{ width: '100%', aspectRatio: 16/9, borderRadius: 8 }} />
      ) : (
        <View className="w-full aspect-video bg-surface/60 rounded-md items-center justify-center">
          <Typography variant="bodySmMuted">No image selected</Typography>
        </View>
      )}
      {error && <Typography variant="bodySmMuted" className="text-red-600">{error}</Typography>}
      <Button title={value?.url ? 'Replace Image' : 'Add Image'} onPress={pick} loading={loading} variant="outline" />
      {loading && <ActivityIndicator />}
    </View>
  );
};

export default AnnouncementImagePicker;
