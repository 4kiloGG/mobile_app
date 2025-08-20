import React from 'react';
import { ScrollView } from 'react-native';
import { Typography } from '../../components/primitives/Typography';
import Card from '../../components/primitives/Card';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/primitives/Button';

export default function HubScreen() {
  const { user, signOut } = useAuth();
  return (
    <ScrollView className="flex-1 px-5 pt-6" contentContainerStyle={{ paddingBottom: 48 }}>      
      <Typography variant="headingLg" className="mb-4">My Hub</Typography>
      <Card className="mb-4">
        <Typography variant="body" className="font-inter-semibold text-base mb-1">Profile</Typography>
        <Typography className="text-charcoal/70 mb-2">User ID: {user?.id}</Typography>
        <Typography className="text-charcoal/70 mb-4">Profile complete: {user?.profileComplete ? 'Yes' : 'No'}</Typography>
        <Button title="Logout" variant="outline" onPress={() => signOut()} />
      </Card>
      <Card>
        <Typography variant="body" className="font-inter-semibold text-base mb-2">Coming Soon</Typography>
        <Typography className="text-charcoal/70">Grades, family points, attendance metrics and more.</Typography>
      </Card>
    </ScrollView>
  );
}
