import React from 'react';
import { View } from 'react-native';
import Card from '@/components/primitives/Card';
import { Typography } from '@/components/primitives/Typography';
import { LinearGradient } from 'expo-linear-gradient';

interface StatCardProps {
  icon?: React.ReactNode;
  label: string;
  value: number | string;
  delta?: string; // e.g., +12%
}

const StatCard: React.FC<StatCardProps> = ({ icon, label, value, delta }) => {
  return (
    <Card padded>
      {/* Accent bar */}
      <LinearGradient
        colors={["#34d399", "#60a5fa"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ height: 4, borderRadius: 9999, marginBottom: 10 }}
      />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {icon ? <View style={{ marginRight: 8 }}>{icon}</View> : null}
          <Typography variant="bodySmMuted">{label}</Typography>
        </View>
        {delta ? <Typography variant="bodySm" className="text-emerald-600">{delta}</Typography> : null}
      </View>

      <Typography variant="headingLg" style={{ marginTop: 6 }}>{value}</Typography>
    </Card>
  );
};

export default StatCard;
