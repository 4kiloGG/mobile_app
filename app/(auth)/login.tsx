

import React, { useState } from 'react';
import { View, Pressable, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import TextField from '../../components/primitives/TextField';
import Button from '../../components/primitives/Button';
import SocialButton from '../../components/primitives/SocialButton';
import { Typography } from '../../components/primitives/Typography';
import { useAuth } from '../../contexts/AuthContext';
import ModalNotice from '../../components/primitives/ModalNotice';
import { loginSchema } from '../../schemas/auth';
import { PendingApprovalError } from '../../services/auth';

const illustration = require('../../assets/images/splash-icon.png');

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const { signIn } = useAuth();
  const [showConfirmNotice, setShowConfirmNotice] = useState(false);
  const router = useRouter();

  const handleLogin = async () => {
    // Client-side validation
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const fieldErrors: { email?: string; password?: string } = {};
      parsed.error.issues.forEach(i => {
        const k = i.path[0] as 'email' | 'password';
        if (!fieldErrors[k]) fieldErrors[k] = i.message;
      });
      setErrors(fieldErrors);
      return;
    } else {
      setErrors({});
    }
    setLoading(true);
    try {
  const res = await signIn(email, password);
  if (!res.profile_complete) {
    router.replace('/(onboarding)/complete-profile');
  } else {
    router.replace('/(main)');
  }
    } catch (e: any) {
      if (e instanceof PendingApprovalError) {
        // Redirect to pending approval screen
        router.replace('/(auth)/pending-approval');
        return;
      }
      
      const msg = e.message || '';
      if (/confirm/i.test(msg) || /not.*confirm/i.test(msg) || /email.*verify/i.test(msg)) {
        setShowConfirmNotice(true);
      } else {
        Alert.alert('Login Failed', msg || 'Error logging in');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-surface">
      <LinearGradient
        colors={['#03291F', '#03291F', '#064434']}
        className="flex-[0.45] items-center justify-center pt-14 px-6"
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      >
        <View className="absolute inset-0 opacity-20">
          <LinearGradient colors={['transparent', '#93913940', '#CDCC8033']} style={{ flex: 1 }} />
        </View>
        <Image source={illustration} resizeMode="contain" className="w-full h-full" style={{ maxHeight: 240 }} />
      </LinearGradient>
  <View className="flex-1 -mt-6 rounded-t-3xl bg-white px-6 pt-8 pb-8 shadow-2xl border-t border-lemongrass/30">
        <View className="items-center mb-6">
          <View className="h-1.5 w-16 bg-lemongrass/60 rounded-full mb-4" />
          <Typography variant="headingXL">Welcome back</Typography>
          <Typography variant="bodySmMuted" className="mt-1">Sign in to continue your journey</Typography>
        </View>
        <View className="flex-row space-x-3 mb-6">
          <SocialButton provider="google" />
          <SocialButton provider="facebook" />
        </View>
  <TextField placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" error={errors.email} />
  <TextField placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry error={errors.password} />
        <Pressable className="items-end mb-5" onPress={() => {}}>
          <Typography variant="bodySmMuted" className="text-forest text-xs">Forgot Password?</Typography>
        </Pressable>
        <Button title="Login" onPress={handleLogin} loading={loading} className="w-full mb-4" />
        <Pressable onPress={() => router.push('/(auth)/registration')}>
          <Typography variant="bodySmMuted" className="text-center">Don't have an account? <Typography className="text-forest font-inter-semibold">Register</Typography></Typography>
        </Pressable>
        <ModalNotice
          open={showConfirmNotice}
          title="Confirm your email"
          message="Your email is not confirmed yet. Please verify via the link we sent to your inbox."
          confirmLabel="Got it"
          onConfirm={() => setShowConfirmNotice(false)}
          onClose={() => setShowConfirmNotice(false)}
        />
      </View>
    </View>
  );
}
