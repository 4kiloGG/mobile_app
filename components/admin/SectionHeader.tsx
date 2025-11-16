import React from 'react';
import { View, ViewProps } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface SectionHeaderProps extends ViewProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ title, subtitle, right, style, ...rest }) => {
  const { colors } = useThemeTokens();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }, style]} {...rest}>
      <View style={{ flex: 1, paddingRight: 8 }}>
        <Typography variant="headingLg">{title}</Typography>
        {subtitle ? <Typography variant="bodySmMuted" style={{ color: colors.textMuted }}>{subtitle}</Typography> : null}
      </View>
      {right ? <View style={{ marginLeft: 8 }}>{right}</View> : null}
    </View>
  );
};

export default SectionHeader;
