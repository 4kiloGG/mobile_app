import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { registerStudent } from '../../services/registration';
import { registrationSchema } from '../../schemas/registration';
import TextField from '../primitives/TextField';
import Button from '../primitives/Button';
import { Typography } from '../primitives/Typography';
import SocialButton from '../primitives/SocialButton';
import ModalNotice from '../primitives/ModalNotice';

export default function RegistrationForm({ onSuccess }: { onSuccess?: () => void }) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ first_name?: string; last_name?: string; email?: string; password?: string }>({});
  const [showSuccess, setShowSuccess] = useState(false);
  const router = useRouter();

  const handleRegister = async () => {
    const parse = registrationSchema.safeParse({ first_name: firstName, last_name: lastName, email, password });
    if (!parse.success) {
      const fieldErrors: any = {};
      parse.error.issues.forEach(issue => {
        const key = issue.path[0] as 'first_name' | 'last_name' | 'email' | 'password';
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    } else {
      setErrors({});
    }
    setLoading(true);
    try {
      const result = await registerStudent(parse.data);
      if (onSuccess) onSuccess();
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
      
      // Show different success messages based on status
      if (result.status === 'pending') {
        setShowSuccess(true);
        // After showing success, redirect to pending approval screen
        setTimeout(() => {
          router.replace('/(auth)/pending-approval');
        }, 2000);
      } else {
        setShowSuccess(true);
      }
    } catch (e: any) {
      setErrors(prev => ({ ...prev, email: e.message || 'Registration failed' }));
    } finally {
      setLoading(false);
    }
  };

  return (
  <View className="flex-1 -mt-8 rounded-t-3xl bg-white px-6 pt-8 pb-6 shadow-2xl border-t border-lemongrass/30">
      <View className="items-center mb-6">
        <View className="h-1.5 w-16 bg-lemongrass/60 rounded-full mb-4" />
        <Typography variant="headingXL">Create account</Typography>
        <Typography variant="bodySmMuted" className="mt-1">Join and start exploring</Typography>
      </View>
      <View className="flex-row space-x-3 mb-6">
        <SocialButton provider="google" />
        <SocialButton provider="facebook" />
      </View>
  <TextField placeholder="First Name" value={firstName} onChangeText={setFirstName} autoCapitalize="words" error={errors.first_name} />
  <TextField placeholder="Last Name" value={lastName} onChangeText={setLastName} autoCapitalize="words" error={errors.last_name} />
  <TextField placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" error={errors.email} />
  <TextField placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry error={errors.password} />
      <Button title="Register" onPress={handleRegister} loading={loading} className="w-full mb-3" />
      <Pressable onPress={() => router.push('/(auth)/login')} className="py-2 items-center">
        <Typography variant="bodySmMuted" className="text-[12px]">Already have an account? <Typography className="text-forest font-inter-semibold">Login</Typography></Typography>
      </Pressable>
      <ModalNotice
        open={showSuccess}
        title="Registration Successful!"
        message="Your account has been created and is pending admin approval. You will be redirected to wait for approval."
        confirmLabel="Continue"
        onConfirm={() => { setShowSuccess(false); router.replace('/(auth)/pending-approval'); }}
        onClose={() => { setShowSuccess(false); }}
      />
    </View>
  );
}
