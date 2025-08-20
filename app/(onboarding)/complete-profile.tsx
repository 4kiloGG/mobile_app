import React, { useState } from 'react';
import { View, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import CompleteProfileForm from '../../components/forms/CompleteProfileForm';
import { useAuth } from '../../contexts/AuthContext';
import { updateMyProfile } from '../../services/profile';
import { ProfileUpdateInput } from '../../schemas/profile';
import ModalNotice from '../../components/primitives/ModalNotice';

export default function CompleteProfileScreen() {
  const { token, user, markProfileComplete } = useAuth();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [showDone, setShowDone] = useState(false);

  const handleSubmit = async (data: ProfileUpdateInput) => {
    if (!token) return Alert.alert('Not authenticated');
    setSaving(true);
    try {
      const res = await updateMyProfile(token, data);
      if (res.profile_complete) {
        markProfileComplete();
        setShowDone(true);
      } else {
        Alert.alert('Still incomplete', 'Please fill all fields to continue');
      }
    } catch (e: any) {
      Alert.alert('Update failed', e.message || 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-white px-6 pt-14" contentContainerStyle={{ paddingBottom: 48 }}>
      <CompleteProfileForm onSubmit={handleSubmit} loading={saving} />
      <ModalNotice
        open={showDone}
        title="All set!"
        message="Your profile is complete. Let's get started."
        confirmLabel="Continue"
        onConfirm={() => { setShowDone(false); router.replace('/(main)'); }}
        onClose={() => { setShowDone(false); router.replace('/(main)'); }}
      />
    </ScrollView>
  );
}
