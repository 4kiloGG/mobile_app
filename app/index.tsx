
import React from 'react';
import { View, Text, Pressable, Image, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';


const illustration = require('../assets/images/splash-icon.png');

export default function WelcomeScreen() {
  const router = useRouter();
  return (
  <View className="flex-1 bg-surface">
      {/* Top Illustration Section */}
      <LinearGradient
        colors={['#03291F', '#03291F', '#064434']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        className="flex-[0.55] items-center justify-center pt-12 px-6"
      >
        <Image
          source={illustration}
          resizeMode="contain"
          className="w-full h-full"
          style={{ maxHeight: 320 }}
        />
      </LinearGradient>

      {/* Bottom Card Section */}
      <View className="flex-1 -mt-4 rounded-t-3xl bg-white px-6 pt-10 pb-8 shadow-2xl border-t border-lemongrass/30">
        <View className="items-center mb-6">
          <View className="h-1.5 w-16 bg-lemongrass/60 rounded-full mb-4" />
          <Text className="text-2xl font-bold text-forest mb-3 tracking-tight text-center">Discover Gibi Gubae</Text>
          <Text className="text-charcoal/60 text-sm leading-relaxed text-center">Your unified hub for students, leaders and admins. Smart, secure and beautifully simple.</Text>
        </View>

        <Pressable
          onPress={() => router.push('/(auth)/registration')}
          className="bg-forest active:bg-forest/90 rounded-xl py-4 items-center shadow-xl shadow-forest/30 mb-4"
        >
          <Text className="text-white text-base font-semibold tracking-wide">Get Started</Text>
        </Pressable>

        <Pressable onPress={() => router.push('/(auth)/login')} className="py-3 items-center">
          <Text className="text-forest font-medium">I already have an account</Text>
        </Pressable>

        {/* Pagination Dots (placeholder for future slides) */}
        <View className="flex-row justify-center items-center mt-4 space-x-2">
          <View className="w-2 h-2 rounded-full bg-forest" />
          <View className="w-2 h-2 rounded-full bg-gray-300" />
          <View className="w-2 h-2 rounded-full bg-gray-300" />
        </View>
        {/* <Text className="text-center text-[10px] text-gray-400 mt-6">© {new Date().getFullYear()} Gibi Gubae</Text> */}
      </View>
    </View>
  );
}
