import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Switch, TextInput, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { Typography } from '@/components/primitives/Typography';
import {
  getBroadcastHistory,
  getBroadcastStats,
  getPushAdminStats,
  previewBroadcastTargets,
  sendBroadcast,
} from '@/services/broadcast';
import type { BroadcastHistory, BroadcastPriority, BroadcastTargetType, PushAdminStats } from '@/schemas/broadcast';

const targets: { value: BroadcastTargetType; label: string }[] = [
  { value: 'all_users', label: 'All users' },
  { value: 'students', label: 'Students' },
  { value: 'teachers', label: 'Teachers' },
  { value: 'admins', label: 'Admins' },
  { value: 'active_users', label: 'Active users' },
  { value: 'specific_users', label: 'Specific users' },
];
const priorities: BroadcastPriority[] = ['low', 'medium', 'high', 'urgent'];

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (error && typeof error === 'object' && 'message' in error && typeof (error as any).message === 'string' && (error as any).message) {
    return (error as any).message;
  }
  return fallback;
};

export default function AdminBroadcastScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState<BroadcastTargetType>('students');
  const [userIdsText, setUserIdsText] = useState('');
  const [priority, setPriority] = useState<BroadcastPriority>('medium');
  const [channels, setChannels] = useState({ email: true, push: true, in_app: true });
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [history, setHistory] = useState<BroadcastHistory[]>([]);
  const [stats, setStats] = useState<{ total_broadcasts: number; total_recipients: number } | null>(null);
  const [pushStats, setPushStats] = useState<PushAdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const sendingRef = useRef(false);
  const confirmingRef = useRef(false);

  const loadHistory = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [recent, summary, devices] = await Promise.all([
        getBroadcastHistory(token),
        getBroadcastStats(token),
        getPushAdminStats(token).catch(() => null),
      ]);
      setHistory(recent);
      setStats(summary);
      setPushStats(devices);
    } catch (error) {
      Alert.alert('Broadcast history unavailable', getErrorMessage(error, 'Could not load broadcast history.'));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void loadHistory(); }, [loadHistory]);

  const preview = async () => {
    if (!token) return;
    setPreviewError(null);
    setPreviewCount(null);
    try {
      const result = await previewBroadcastTargets(token, target);
      setPreviewCount(result.target_count);
    } catch (error) {
      setPreviewError(getErrorMessage(error, 'Could not preview recipients.'));
    }
  };

  const confirmSend = () => {
    if (confirmingRef.current || sendingRef.current) return;
    const cleanTitle = title.trim();
    const cleanMessage = message.trim();
    const ids = userIdsText.split(/[\s,]+/).map(id => id.trim()).filter(Boolean);
    if (!cleanTitle || !cleanMessage) {
      Alert.alert('Title and message required', 'Enter both before sending.');
      return;
    }
    if (cleanTitle.length > 255 || cleanMessage.length > 1000) {
      Alert.alert('Message too long', 'The title limit is 255 characters and the message limit is 1,000 characters.');
      return;
    }
    if (target === 'specific_users' && ids.length === 0) {
      Alert.alert('User IDs required', 'Enter one or more user IDs for this audience.');
      return;
    }
    if (!channels.email && !channels.push && !channels.in_app) {
      Alert.alert('Choose a channel', 'Turn on at least one delivery channel.');
      return;
    }
    const recipientLabel = target === 'specific_users'
      ? `${ids.length} entered user ID(s). The actual recipient count will be determined by the server.`
      : previewCount == null ? 'the selected audience' : `${previewCount} recipient(s)`;
    confirmingRef.current = true;
    Alert.alert('Confirm broadcast', `Send “${cleanTitle}” to ${recipientLabel}?`, [
      { text: 'Cancel', style: 'cancel', onPress: () => { confirmingRef.current = false; } },
      { text: 'Send once', style: 'destructive', onPress: () => { confirmingRef.current = false; void doSend(cleanTitle, cleanMessage, ids); } },
    ], { cancelable: true, onDismiss: () => { confirmingRef.current = false; } });
  };

  const doSend = async (cleanTitle: string, cleanMessage: string, ids: string[]) => {
    if (!token || sendingRef.current) return;
    sendingRef.current = true;
    setBusy(true);
    try {
      const response = await sendBroadcast(token, {
        title: cleanTitle,
        message: cleanMessage,
        target_type: target,
        target_user_ids: target === 'specific_users' ? ids : undefined,
        priority,
        channels,
      });
      Alert.alert('Broadcast result', `${response.message}\nRecipients: ${response.target_count}\nStatus: ${response.status}`);
      if (response.status !== 'failed') {
        setTitle('');
        setMessage('');
        setPreviewCount(null);
        await loadHistory();
      }
    } catch (error) {
      Alert.alert('Broadcast failed', getErrorMessage(error, 'Could not send the broadcast.'));
    } finally {
      sendingRef.current = false;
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
  } as const;

  const pill = (label: string, selected: boolean, onPress: () => void, key: string) => (
    <Button key={key} title={label} variant={selected ? 'solid' : 'outline'} onPress={onPress} disabled={busy} />
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: spacing[5], paddingTop: spacing[8], gap: spacing[4], paddingBottom: 72 }}>
      <Typography variant="headingLg">Admin Broadcast</Typography>
      {stats ? (
        <Typography variant="bodySmMuted">
          {`${stats.total_broadcasts} broadcasts · ${stats.total_recipients} recipients${pushStats ? ` · ${pushStats.active_devices}/${pushStats.total_devices} push devices active` : ''}`}
        </Typography>
      ) : null}
      <Card padded style={{ gap: 10 }}>
        <Typography variant="headingSm">Compose</Typography>
        <TextInput accessibilityLabel="Broadcast title" placeholder="Title (max 255 characters)" placeholderTextColor={colors.textMuted} maxLength={255} value={title} onChangeText={setTitle} style={inputStyle} />
        <TextInput accessibilityLabel="Broadcast message" placeholder="Message (max 1,000 characters)" placeholderTextColor={colors.textMuted} multiline maxLength={1000} value={message} onChangeText={setMessage} style={[inputStyle, { minHeight: 100, textAlignVertical: 'top' }]} />
        <Typography variant="bodySmMuted">Audience</Typography>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {targets.map(item => pill(item.label, target === item.value, () => { setTarget(item.value); setPreviewCount(null); setPreviewError(null); }, item.value))}
        </View>
        {target === 'specific_users' ? (
          <TextInput accessibilityLabel="User IDs" placeholder="User IDs, separated by spaces or commas" placeholderTextColor={colors.textMuted} value={userIdsText} onChangeText={value => { setUserIdsText(value); setPreviewCount(null); }} style={inputStyle} />
        ) : null}
        <Typography variant="bodySmMuted">Priority</Typography>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {priorities.map(value => pill(value.toUpperCase(), priority === value, () => setPriority(value), value))}
        </View>
        {(['in_app', 'push', 'email'] as const).map(channel => (
          <View key={channel} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="bodySm">{channel === 'in_app' ? 'In app' : channel.toUpperCase()}</Typography>
            <Switch disabled={busy} value={channels[channel]} onValueChange={value => setChannels(previous => ({ ...previous, [channel]: value }))} />
          </View>
        ))}
        {target === 'specific_users' ? (
          <Typography variant="bodySmMuted">
            Entered user IDs: {userIdsText.split(/[\s,]+/).map(id => id.trim()).filter(Boolean).length}. Actual recipients will be determined by the server.
          </Typography>
        ) : (
          <>
            <Button title="Preview recipients" variant="outline" disabled={busy} onPress={() => void preview()} />
            {previewCount !== null ? <Typography variant="bodySm">Estimated recipients: {previewCount}</Typography> : null}
          </>
        )}
        {previewError ? <Typography variant="bodySm" style={{ color: colors.statusError }}>{previewError}</Typography> : null}
        <Button title={busy ? 'Sending…' : 'Review and Send'} disabled={busy} onPress={confirmSend} />
      </Card>
      <Typography variant="headingSm">Recent broadcasts</Typography>
      {loading ? <ActivityIndicator /> : history.length === 0 ? (
        <Card padded><Typography variant="bodySmMuted">No broadcasts yet.</Typography></Card>
      ) : history.map(item => (
        <Card key={item.id} padded style={{ gap: 4 }}>
          <Typography variant="bodySm" style={{ fontWeight: '700' }}>{item.title}</Typography>
          <Typography variant="bodySmMuted">{item.target_type} · {item.sent_count}/{item.target_count} sent · {item.failed_count} failed · {item.status}</Typography>
          <Typography variant="bodyXs">{item.created_at}</Typography>
        </Card>
      ))}
      {loading ? null : <Button title="Refresh history" variant="outline" onPress={() => void loadHistory()} />}
    </ScrollView>
  );
}
