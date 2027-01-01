import React, { useCallback, useState, useMemo } from 'react';
import { FlatList, View, Pressable } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { spacing } from '@/theme/spacing';
import { StudentSummary } from '@/schemas/student';
import { formatMemberIdentity } from '@/utils/ethiopian-calendar';

export type RoleCategory = 'mother' | 'father' | 'apostle';

interface Props {
  students: StudentSummary[];
  selected: { mother: Set<string>; father: Set<string>; apostle: Set<string> };
  activeRole: RoleCategory;
  onToggle: (id: string, role: RoleCategory) => void;
  loading?: boolean;
}

const RoleBadge: React.FC<{ role: RoleCategory }> = ({ role }) => {
  const label = role === 'mother' ? 'Mother' : role === 'father' ? 'Father' : 'Apostle';
  return <Typography variant="bodyXs" style={{ opacity: 0.7 }}>{label}</Typography>;
};

export const CandidateSelectionList: React.FC<Props> = ({ students, selected, activeRole, onToggle, loading }) => {
  const renderItem = useCallback(({ item }: { item: StudentSummary }) => {
    const isSelected = selected[activeRole].has(item.id);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        onPress={() => onToggle(item.id, activeRole)}
        style={{ paddingVertical: spacing[2], paddingHorizontal: spacing[2], flexDirection: 'row', alignItems: 'center', opacity: loading ? 0.5 : 1 }}
      >
        <View style={{ flex:1 }}>
          <Typography variant="bodySm" style={{ marginBottom: 2 }}>{item.full_name || item.id}</Typography>
          <Typography variant="bodyXs" style={{ opacity: 0.7 }}>{[item.department, formatMemberIdentity(item.member_id, item.batch_year, item.year_of_study, item.academic_year)].filter(Boolean).join(' • ')}</Typography>
        </View>
        {isSelected && <RoleBadge role={activeRole} />}
      </Pressable>
    );
  }, [activeRole, onToggle, selected, loading]);

  const keyExtractor = useCallback((item: StudentSummary) => item.id, []);
  const data = useMemo(() => students, [students]);

  if (loading) {
    return (
      <Card>
        <Typography variant="bodySmMuted">Loading candidates...</Typography>
      </Card>
    );
  }

  if (!loading && data.length === 0) {
    return (
      <Card>
        <Typography variant="bodySmMuted">No students found. Try another year, or choose All.</Typography>
      </Card>
    );
  }

  return (
    <Card>
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ItemSeparatorComponent={() => <View style={{ height: spacing[1] }} />}
      />
    </Card>
  );
};

export default CandidateSelectionList;
