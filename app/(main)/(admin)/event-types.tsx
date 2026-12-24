import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, TextInput, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { Typography } from '@/components/primitives/Typography';
import { listEventTypes, type EventType } from '@/services/events/events';
import { createEventType, updateEventType } from '@/services/events/eventsAdmin';

export default function AdminEventTypesScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const [items, setItems] = useState<EventType[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const list = await listEventTypes(true, token);
      setItems(list);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load event types');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async () => {
    if (!token) return;
    if (!name.trim()) {
      Alert.alert('Name required', 'Enter an event type name.');
      return;
    }
    setBusy(true);
    try {
      await createEventType(
        {
          name: name.trim(),
          description: description.trim() || null,
          sort_order: items.length + 1,
        },
        token
      );
      setName('');
      setDescription('');
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to create event type');
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (et: EventType) => {
    if (!token) return;
    setBusy(true);
    try {
      await updateEventType(et.id, { active: !et.active }, token);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to update event type');
    } finally {
      setBusy(false);
    }
  };

  const inputStyle = {
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    backgroundColor: colors.surfaceAlt,
    color: colors.charcoal,
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}
      contentContainerStyle={{ padding: 20, gap: spacing[4], paddingBottom: 72 }}
    >
      <Typography variant="headingLg">Event Types</Typography>

      <Card padded style={{ gap: 10 }}>
        <Typography variant="headingSm">Add Event Type</Typography>
        <TextInput
          placeholder="Type name (e.g. Prayer Night)"
          placeholderTextColor={colors.textMuted}
          value={name}
          onChangeText={setName}
          style={inputStyle}
        />
        <TextInput
          placeholder="Description (optional)"
          placeholderTextColor={colors.textMuted}
          value={description}
          onChangeText={setDescription}
          style={inputStyle}
        />
        <Button title="Add Type" disabled={busy} onPress={() => void handleCreate()} />
      </Card>

      {loading ? (
        <ActivityIndicator />
      ) : items.length === 0 ? (
        <Card padded>
          <Typography variant="bodySmMuted">No event types configured.</Typography>
        </Card>
      ) : (
        items.map(et => (
          <Card key={et.id} padded style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Typography variant="headingSm">{et.name}</Typography>
                <Typography variant="bodySmMuted">
                  {et.active ? 'Active' : 'Inactive'}{et.description ? ` · ${et.description}` : ''}
                </Typography>
              </View>
              <Button
                title={et.active ? 'Deactivate' : 'Activate'}
                variant="outline"
                disabled={busy}
                onPress={() => void handleToggle(et)}
              />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}
