
import RegistrationForm from '../../components/forms/RegistrationForm';
import { LinearGradient } from 'expo-linear-gradient';
import { View, Image } from 'react-native';
import React from 'react';

const illustration = require('../../assets/images/splash-icon.png');

export default function RegistrationScreen() {
  return (
    <View className="flex-1 bg-surface">
      <LinearGradient
        colors={['#03291F', '#03291F', '#064434']}
        className="flex-[0.42] items-center justify-center pt-14 px-6"
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      >
        <Image source={illustration} resizeMode="contain" className="w-full h-full" style={{ maxHeight: 220 }} />
      </LinearGradient>
      <RegistrationForm />
    </View>
  );
}
