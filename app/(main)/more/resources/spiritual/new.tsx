import React, { useState } from 'react';
import { ScrollView, View, TextInput, Pressable, Alert } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { useRouter } from 'expo-router';
import { createResource } from '@/services/resources';

export default function SpiritualNewScreen() {
  const { isAdmin, token } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [year, setYear] = useState('');
  const [description, setDescription] = useState('');

  const onSave = async () => {
    if (!isAdmin) return;
    if (!title.trim()) { Alert.alert('Validation', 'Title is required'); return; }
    try {
      await createResource({ type: 'spiritual_book', title: title.trim(), author: author || undefined, year: year ? Number(year) : undefined, description: description || undefined }, token || undefined);
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to create');
    }
  };

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      <Typography variant="headingLg" className="mb-6 font-inter-semibold">New Spiritual Book</Typography>
      <View style={{ gap: 12 }}>
        <TextInput placeholder="Title" value={title} onChangeText={setTitle} style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111' }} />
        <TextInput placeholder="Author" value={author} onChangeText={setAuthor} style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111' }} />
        <TextInput placeholder="Year" value={year} onChangeText={setYear} keyboardType="numeric" style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111' }} />
        <TextInput placeholder="Description" value={description} onChangeText={setDescription} multiline style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, minHeight:100, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111' }} />
        <Pressable onPress={onSave} style={{ paddingVertical:12, alignItems:'center', backgroundColor: '#2563eb', borderRadius:8 }}>
          <Typography className="text-white">Save</Typography>
        </Pressable>
      </View>
    </ScrollView>
  );
}
