import { View, Text } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Button from '@/components/primitives/Button';
import { useRouter, useLocalSearchParams } from 'expo-router';

// Legacy screen kept as a thin wrapper for backward links. Redirects to the new modular manager.
export default function AdminCourseManagerScreen() {
  const { isAdmin } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const { courseId } = useLocalSearchParams<{ courseId?: string }>();

  if (!isAdmin) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><Text style={{ color: colors.textMuted }}>Admin only</Text></View>;

  return (
    <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg, padding:16 }}>
      <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:18, marginBottom:8 }}>Course Manager moved</Text>
      <Text style={{ color: colors.textMuted, textAlign:'center', marginBottom:16 }}>
        We’ve upgraded to a modular manager. Continue to the new Overview screen.
      </Text>
      <Button title='Open Course Manager' onPress={() => router.replace({ pathname: '/(main)/(admin)/courses/(course)/overview', params: { courseId: courseId as any } })} />
    </View>
  );
}
