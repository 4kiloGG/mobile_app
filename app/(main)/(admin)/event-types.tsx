import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { listEventTypes, type EventType } from '@/services/events/events';
import { createEventType, updateEventType } from '@/services/events/eventsAdmin';

export default function AdminEventTypesScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [items, setItems] = useState<EventType[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listEventTypes(true, token);
      setItems(list);
    } catch (e: any) {
      setError(e?.message || 'Failed to load event types');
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
        token,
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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Event Types"
        subtitle="Manage fellowship event categories"
        icon="pricetags-outline"
        onBack={() => router.back()}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: horizontalPad, paddingBottom: 72 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && items.length > 0}
            onRefresh={() => void load()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Card padded style={{ gap: 10 }}>
          <Typography variant="headingSm">Add Event Type</Typography>
          <TextInput
            accessibilityLabel="Event type name"
            placeholder="Type name (e.g. Prayer Night)"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
            style={inputStyle}
          />
          <TextInput
            accessibilityLabel="Event type description"
            placeholder="Description (optional)"
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            style={inputStyle}
          />
          <Button title="Add Type" disabled={busy} onPress={() => void handleCreate()} />
        </Card>

        {loading && items.length === 0 ? (
          <ListSkeleton count={3} />
        ) : error && items.length === 0 ? (
          <LoadError message={error} onRetry={() => void load()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="pricetags-outline"
            title="No event types"
            description="No event types configured."
          />
        ) : (
          items.map(et => (
            <Card key={et.id} padded style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <Typography variant="headingSm">{et.name}</Typography>
                    <StatusBadge
                      label={et.active ? 'Active' : 'Inactive'}
                      tone={et.active ? 'success' : 'neutral'}
                    />
                  </View>
                  {et.description ? (
                    <Typography variant="bodySmMuted">{et.description}</Typography>
                  ) : null}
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
    </KeyboardAvoidingView>
  );
}
