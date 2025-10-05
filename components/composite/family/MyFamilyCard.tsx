import React from 'react';
import Card from '@/components/primitives/Card';
import { Typography } from '@/components/primitives/Typography';
import { FamilyWithMembers } from '@/schemas/family';
import { View } from 'react-native';
import { spacing } from '@/theme/spacing';

interface Props { family: FamilyWithMembers | null | undefined; loading?: boolean; }

export default function MyFamilyCard({ family, loading }: Props) {
  if (loading) {
    return (
      <Card className="mb-6">
        <Typography variant="headingSm" className="mb-2">My Family</Typography>
        <Typography variant="bodySmMuted">Loading...</Typography>
      </Card>
    );
  }
  if (!family) {
    return (
      <Card className="mb-6">
        <Typography variant="headingSm" className="mb-2">My Family</Typography>
        <Typography variant="bodySmMuted">You're not assigned to a family yet.</Typography>
      </Card>
    );
  }
  const MAX_MEMBER_LINES = 5; // design decision; extracted to constant to avoid magic literal
  const MAX_APOSTLE_LINES = 3;
  const containerGap = spacing[2];
  const sectionGap = spacing[1];
  const sectionMargin = spacing[2];

  return (
    <Card style={{ marginBottom: spacing[6] }}>
      <Typography variant="headingSm" style={{ marginBottom: spacing[2] }}>My Family</Typography>
      <Typography variant="bodySm" className="font-inter-semibold" style={{ marginBottom: spacing[3] }}>Code: {family.code}</Typography>
      <View style={{ marginBottom: sectionMargin }}>
        <Typography variant="bodySmMuted" style={{ marginBottom: sectionGap }}>Members ({family.members.length})</Typography>
        {family.members.slice(0, MAX_MEMBER_LINES).map(m => (
          <Typography key={m.user_id} variant="bodyXs">• {m.user_id}{m.is_leader ? ' (Leader)' : ''}</Typography>
        ))}
        {family.members.length > MAX_MEMBER_LINES && (
          <Typography variant="bodySmMuted" style={{ marginTop: sectionGap }}>+ {family.members.length - MAX_MEMBER_LINES} more</Typography>
        )}
      </View>
      {family.apostles && family.apostles.length > 0 && (
        <View style={{ marginTop: sectionGap }}>
          <Typography variant="bodySmMuted" style={{ marginBottom: sectionGap }}>Apostles ({family.apostles.length})</Typography>
          {family.apostles.slice(0, MAX_APOSTLE_LINES).map(a => (
            <Typography key={a.user_id} variant="bodyXs">• {a.user_id}</Typography>
          ))}
          {family.apostles.length > MAX_APOSTLE_LINES && (
            <Typography variant="bodySmMuted" style={{ marginTop: sectionGap }}>+ {family.apostles.length - MAX_APOSTLE_LINES} more</Typography>
          )}
        </View>
      )}
    </Card>
  );
}
