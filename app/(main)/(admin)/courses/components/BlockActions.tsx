import React from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface BlockActionsProps {
  blockId: string;
  title: string;
  sequence: number;
  onEdit: () => void;
  onDelete: () => void;
}

const BlockActions: React.FC<BlockActionsProps> = ({ blockId, title, sequence, onEdit, onDelete }) => {
  const { colors } = useThemeTokens();
  const iconSize = 18;
  const hit = { top: 8, bottom: 8, left: 8, right: 8 } as const;

  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Pressable
        accessibilityLabel="Edit block"
        hitSlop={hit}
        onPress={onEdit}
        style={{ padding: 6, borderRadius: 8, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.surfaceAlt }}
      >
        <Ionicons name="create-outline" size={iconSize} color={colors.charcoal} />
      </Pressable>
      <Pressable
        accessibilityLabel="Delete block"
        hitSlop={hit}
        onPress={onDelete}
        style={{ padding: 6, borderRadius: 8, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.surfaceAlt }}
      >
        <Ionicons name="trash-outline" size={iconSize} color={colors.danger || '#d11'} />
      </Pressable>
    </View>
  );
};

export default BlockActions;
