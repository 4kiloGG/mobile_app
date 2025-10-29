import React, { useState, useEffect } from 'react';
import { View, Switch, Button } from 'react-native';
import { useNotificationPreferences } from '@/contexts/NotificationPreferencesContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import { Typography } from '@/components/primitives/Typography';

type Props = {
  category: string;
};

const CategoryDetail: React.FC<Props> = ({ category }) => {
  const { preferences, updatePreferences, loading, error } = useNotificationPreferences();
  const { colors } = useThemeTokens();
  const settings = (preferences && (preferences as any)[category]) || {};

  const [localSettings, setLocalSettings] = useState({
    in_app: !!settings.in_app,
    push: !!settings.push,
    email: !!settings.email,
  });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLocalSettings({
      in_app: !!settings.in_app,
      push: !!settings.push,
      email: !!settings.email,
    });
    setDirty(false);
  }, [settings.in_app, settings.push, settings.email]);

  const handleToggle = (channel: 'in_app' | 'push' | 'email', value: boolean) => {
    setLocalSettings(prev => ({ ...prev, [channel]: value }));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    await updatePreferences({
      [category]: { ...localSettings },
    });
    setSaving(false);
    setDirty(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 20 }}>
      <Card padded style={{ marginBottom: 24 }}>
        <Typography variant="headingMd" style={{ marginBottom: 8, color: colors.primary }}>
          {category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
        </Typography>
        <Typography variant="bodySmMuted" style={{ marginBottom: 16, color: colors.charcoal }}>
          Manage notification channels for this category
        </Typography>
        <View style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography style={{ color: colors.primary }}>In-App</Typography>
            <Switch
              value={localSettings.in_app}
              onValueChange={v => handleToggle('in_app', v)}
              disabled={saving}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography style={{ color: colors.primary }}>Push</Typography>
            <Switch
              value={localSettings.push}
              onValueChange={v => handleToggle('push', v)}
              disabled={saving}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography style={{ color: colors.primary }}>Email</Typography>
            <Switch
              value={localSettings.email}
              onValueChange={v => handleToggle('email', v)}
              disabled={saving}
            />
          </View>
        </View>
        {dirty && (
          <Button title={saving ? 'Saving...' : 'Save Changes'} onPress={handleSave} disabled={saving} color={colors.primary} />
        )}
        {error && (
          <Typography variant="bodySmMuted" style={{ marginTop: 12, color: colors.charcoal }}>
            {error}
          </Typography>
        )}
      </Card>
    </View>
  );
};

export default CategoryDetail;
