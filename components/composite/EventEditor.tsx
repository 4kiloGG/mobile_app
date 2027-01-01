import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, TextInput, Pressable, ScrollView, NativeSyntheticEvent, TextInputSelectionChangeEventData, Keyboard, Platform } from 'react-native';
import { Typography } from '../primitives/Typography';
import MediaImagePicker from '../forms/MediaImagePicker';
import MarkdownToolbar, { MarkdownAction } from '@/components/forms/MarkdownToolbar';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useColor } from '@/hooks/useColor';
import DateTimeField from '@/components/forms/DateTimeField';
import { isValidISODateTime } from '@/utils/datetime';
import { useToast } from '@/components/primitives/Toast';
import { listEventTypes, type EventType } from '@/services/events/events';

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
const REMINDER_PRESETS: { label: string; minutes: number }[] = [
  { label: '1 hour before', minutes: 60 },
  { label: '3 hours before', minutes: 180 },
  { label: '1 day before', minutes: 1440 },
  { label: '2 days before', minutes: 2880 },
  { label: '1 week before', minutes: 10080 },
];

interface EventInitial {
  title?: string;
  description?: string | null;
  event_type_id?: string | null;
  starts_at?: string; // ISO
  ends_at?: string | null;
  qr_opens_at?: string | null;
  qr_closes_at?: string | null;
  location?: string | null;
  reminder_offsets_minutes?: number[];
  image_path?: string | null;
  image_alt?: string | null;
}

interface Props {
  initial?: EventInitial;
  eventTypes?: EventType[];
  loading?: boolean;
  submitLabel?: string;
  onSubmit: (data: {
    title: string;
    description: string;
    event_type_id?: string | null;
    starts_at: string;
    ends_at: string;
    qr_opens_at?: string | null;
    qr_closes_at?: string | null;
    location?: string | null;
    reminder_offsets_minutes: number[];
    image_path?: string | null;
    image_alt?: string | null;
  }) => Promise<void>;
  onCancel?: () => void;
}

// Event editor reuses markdown for description (optional rich formatting).
export default function EventEditor({ initial, eventTypes: eventTypesProp, loading, submitLabel = 'Save', onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState(initial?.title || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [eventTypeId, setEventTypeId] = useState<string | null>(initial?.event_type_id ?? null);
  const [loadedEventTypes, setLoadedEventTypes] = useState<EventType[]>(eventTypesProp ?? []);
  const eventTypes = eventTypesProp ?? loadedEventTypes;
  useEffect(() => {
    if (eventTypesProp) return;
    let active = true;
    listEventTypes(false)
      .then(items => { if (active) setLoadedEventTypes(items); })
      .catch(() => {});
    return () => { active = false; };
  }, [eventTypesProp]);
  const [location, setLocation] = useState(initial?.location || '');
  const [startsAt, setStartsAt] = useState(initial?.starts_at || '');
  const [endsAt, setEndsAt] = useState(initial?.ends_at || '');
  const [qrOpensAt, setQrOpensAt] = useState(initial?.qr_opens_at || '');
  const [qrClosesAt, setQrClosesAt] = useState(initial?.qr_closes_at || '');
  const [reminderOffsets, setReminderOffsets] = useState<number[]>(
    initial?.reminder_offsets_minutes !== undefined ? initial.reminder_offsets_minutes : [1440]
  );

  const toggleReminderOffset = (minutes: number) => {
    setReminderOffsets(prev => {
      const next = prev.includes(minutes) ? prev.filter(m => m !== minutes) : [...prev, minutes];
      return next.sort((a, b) => b - a);
    });
  };
  const [image, setImage] = useState<{ path: string; url: string; alt?: string | null } | null>(initial?.image_path ? { path: initial.image_path, url: initial.image_path, alt: initial.image_alt } : null);
  const [alt, setAlt] = useState(initial?.image_alt || '');
  const [error, setError] = useState<string | null>(null);
  const [startsError, setStartsError] = useState<string | null>(null);
  const [endsError, setEndsError] = useState<string | null>(null);
  const [qrOpensError, setQrOpensError] = useState<string | null>(null);
  const [qrClosesError, setQrClosesError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState(false);
  const descRef = useRef<TextInput | null>(null);
  const selectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });
  const { colors } = useThemeTokens();
  const bgSurface = useColor('surface').color;
  const bgSurfaceAlt = useColor('surfaceAlt').color;
  const borderColor = useColor('outline').color;
  const textMuted = useColor('textMuted').color;
  const textColor = useColor('text').color;
  const primaryColor = colors.primary;
  const dangerColor = colors.danger;
  const { show } = useToast();

  const applyWrap = (start: string, end: string = start) => {
    setDescription(prev => {
      const { start: s, end: e } = selectionRef.current;
      if (s === e) {
        const insertion = start + end;
        const next = prev.slice(0, s) + insertion + prev.slice(e);
        selectionRef.current = { start: s + start.length, end: s + start.length };
        return next;
      }
      const before = prev.slice(0, s);
      const selected = prev.slice(s, e);
      const after = prev.slice(e);
      const next = before + start + selected + end + after;
      const caret = before.length + start.length + selected.length + end.length;
      selectionRef.current = { start: caret, end: caret };
      return next;
    });
  };

  const insertAtCursor = (text: string) => {
    setDescription(prev => {
      const { start: s, end: e } = selectionRef.current;
      const before = prev.slice(0, s);
      const after = prev.slice(e);
      const newPos = s + text.length;
      selectionRef.current = { start: newPos, end: newPos };
      return before + text + after;
    });
  };

  const onSelectionChange = (e: NativeSyntheticEvent<TextInputSelectionChangeEventData>) => {
    selectionRef.current = e.nativeEvent.selection;
  };

  const onAction = useCallback((action: MarkdownAction) => {
    if (action !== 'preview') descRef.current?.focus();
    const wrap = (token: string) => applyWrap(token, token);
    switch (action) {
      case 'bold': wrap('**'); break;
      case 'italic': wrap('*'); break;
      case 'h1': insertAtCursor('\n# '); break;
      case 'h2': insertAtCursor('\n## '); break;
      case 'ul': insertAtCursor('\n- '); break;
      case 'quote': insertAtCursor('\n> '); break;
      case 'code': wrap('`'); break;
      case 'codeBlock': insertAtCursor('\n```\ncode\n```\n'); break;
      case 'link': insertAtCursor('[text](https://)'); break;
      case 'image': insertAtCursor('![alt](https://)'); break;
      case 'preview': Keyboard.dismiss(); setPreview(p => !p); break;
    }
  }, []);

  const handleSubmit = async () => {
    setError(null);
    setStartsError(null);
    setEndsError(null);
    setQrOpensError(null);
    setQrClosesError(null);

    if (!title.trim()) {
      setError('Title required');
      show('Title required', 'error');
      return;
    }
    if (!startsAt.trim()) {
      setError('Start time required');
      setStartsError('Required');
      show('Start time required', 'error');
      return;
    }
    if (!isValidISODateTime(startsAt.trim())) {
      setStartsError('Invalid datetime');
      show('Invalid start datetime', 'error');
      return;
    }
    if (!endsAt.trim()) {
      setError('End time required');
      setEndsError('Required');
      show('End time required', 'error');
      return;
    }
    if (!isValidISODateTime(endsAt.trim())) {
      setEndsError('Invalid datetime');
      show('Invalid end datetime', 'error');
      return;
    }

    const startDate = new Date(startsAt.trim());
    const endDate = new Date(endsAt.trim());
    if (endDate <= startDate) {
      setEndsError('End must be after start');
      show('End time must be after start', 'error');
      return;
    }

    if (qrOpensAt.trim() && !isValidISODateTime(qrOpensAt.trim())) {
      setQrOpensError('Invalid datetime');
      show('Invalid QR open datetime', 'error');
      return;
    }
    if (qrClosesAt.trim() && !isValidISODateTime(qrClosesAt.trim())) {
      setQrClosesError('Invalid datetime');
      show('Invalid QR close datetime', 'error');
      return;
    }

    const effectiveQrOpens = qrOpensAt.trim()
      ? new Date(qrOpensAt.trim())
      : new Date(startDate.getTime() - TWELVE_HOURS_MS);
    const effectiveQrCloses = qrClosesAt.trim()
      ? new Date(qrClosesAt.trim())
      : endDate;

    if (effectiveQrCloses > endDate) {
      setQrClosesError('QR close time must be on or before event end');
      show('QR close time must be on or before event end', 'error');
      return;
    }
    if (effectiveQrOpens >= effectiveQrCloses) {
      setQrOpensError('QR open time must be before QR close time');
      show('QR open time must be before QR close time', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        event_type_id: eventTypeId,
        // Picked times have no offset and stored ones are UTC, so send every time as UTC.
        starts_at: startDate.toISOString(),
        ends_at: endDate.toISOString(),
        qr_opens_at: qrOpensAt.trim() ? effectiveQrOpens.toISOString() : null,
        qr_closes_at: qrClosesAt.trim() ? effectiveQrCloses.toISOString() : null,
        location: location.trim() || null,
        reminder_offsets_minutes: reminderOffsets,
        image_path: image?.path,
        image_alt: alt || null,
      });
      show('Event saved', 'success');
    } catch (e: any) {
      const msg = e?.message || 'Failed to save';
      setError(msg);
      show(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const baseInputStyle = {
    backgroundColor: bgSurface,
    borderColor,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: textColor,
    fontSize: 16,
    lineHeight: 24,
  } as const;

  return (
    <View style={{ paddingBottom: 8 }}>
      {error && <Typography style={{ color: dangerColor }} className="mb-2">{error}</Typography>}
      <MediaImagePicker entity="event" value={image} onChange={(v) => { setImage(v); if (!alt && v?.alt) setAlt(v.alt); }} />
      {image && (
        <TextInput
          placeholder="Image alt text (accessibility)"
          value={alt}
          onChangeText={setAlt}
          editable={!submitting && !loading}
          className="border border-gray-300 rounded px-3 py-2 mt-2 mb-3"
        />
      )}
      <TextInput
        placeholder="Title"
        placeholderTextColor={textMuted}
        value={title}
        onChangeText={setTitle}
        editable={!submitting && !loading}
        style={[baseInputStyle, { marginBottom: 14 }]}
      />
      {eventTypes.length > 0 ? (
        <View style={{ marginBottom: 14 }}>
          <Typography variant="bodySmMuted" style={{ color: textMuted, marginBottom: 8 }}>
            Event Type (optional)
          </Typography>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Pressable
              onPress={() => setEventTypeId(null)}
              disabled={submitting || loading}
              style={{
                paddingVertical: 6,
                paddingHorizontal: 12,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: eventTypeId === null ? primaryColor : borderColor,
                backgroundColor: eventTypeId === null ? primaryColor : bgSurface,
              }}
            >
              <Typography variant="bodySm" style={{ color: eventTypeId === null ? colors.primaryContrast : textColor }}>
                None
              </Typography>
            </Pressable>
            {eventTypes.map(et => {
              const selected = eventTypeId === et.id;
              return (
                <Pressable
                  key={et.id}
                  onPress={() => setEventTypeId(et.id)}
                  disabled={submitting || loading}
                  style={{
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: selected ? primaryColor : borderColor,
                    backgroundColor: selected ? primaryColor : bgSurface,
                  }}
                >
                  <Typography variant="bodySm" style={{ color: selected ? colors.primaryContrast : textColor }}>
                    {et.name}
                  </Typography>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      <View style={{ flexDirection: Platform.OS === 'web' ? 'row' : 'column', gap: 12, marginBottom: 4 }}>
        <View style={{ flex: 1 }}>
          <DateTimeField
            label="Starts"
            value={startsAt}
            onChange={(iso) => { setStartsAt(iso); setStartsError(null); }}
            required
            error={startsError}
            disabled={submitting || loading}
          />
        </View>
        <View style={{ flex: 1 }}>
          <DateTimeField
            label="Ends"
            value={endsAt}
            onChange={(iso) => { setEndsAt(iso); setEndsError(null); }}
            required
            error={endsError}
            disabled={submitting || loading}
          />
        </View>
      </View>

      <Typography variant="bodySmMuted" style={{ color: textMuted, marginBottom: 8 }}>
        QR check-in window (optional — defaults to 12 hours before start until event end)
      </Typography>
      <View style={{ flexDirection: Platform.OS === 'web' ? 'row' : 'column', gap: 12, marginBottom: 4 }}>
        <View style={{ flex: 1 }}>
          <DateTimeField
            label="QR Opens (optional)"
            value={qrOpensAt}
            onChange={(iso) => { setQrOpensAt(iso); setQrOpensError(null); }}
            error={qrOpensError}
            disabled={submitting || loading}
          />
          {qrOpensAt ? (
            <Pressable
              onPress={() => { setQrOpensAt(''); setQrOpensError(null); }}
              disabled={submitting || loading}
              style={{ marginTop: -8, marginBottom: 10, alignSelf: 'flex-start' }}
            >
              <Typography variant="bodySm" style={{ color: textMuted }}>Clear QR open time</Typography>
            </Pressable>
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <DateTimeField
            label="QR Closes (optional)"
            value={qrClosesAt}
            onChange={(iso) => { setQrClosesAt(iso); setQrClosesError(null); }}
            error={qrClosesError}
            disabled={submitting || loading}
          />
          {qrClosesAt ? (
            <Pressable
              onPress={() => { setQrClosesAt(''); setQrClosesError(null); }}
              disabled={submitting || loading}
              style={{ marginTop: -8, marginBottom: 10, alignSelf: 'flex-start' }}
            >
              <Typography variant="bodySm" style={{ color: textMuted }}>Clear QR close time</Typography>
            </Pressable>
          ) : null}
        </View>
      </View>

      <TextInput
        placeholder="Location (optional)"
        placeholderTextColor={textMuted}
        value={location}
        onChangeText={setLocation}
        editable={!submitting && !loading}
        style={[baseInputStyle, { marginBottom: 14 }]}
      />

      <View style={{ marginBottom: 14 }}>
        <Typography variant="bodySmMuted" style={{ color: textMuted, marginBottom: 8 }}>
          Scheduled Reminders
        </Typography>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Pressable
            onPress={() => setReminderOffsets([])}
            disabled={submitting || loading}
            style={{
              paddingVertical: 6,
              paddingHorizontal: 12,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: reminderOffsets.length === 0 ? primaryColor : borderColor,
              backgroundColor: reminderOffsets.length === 0 ? primaryColor : bgSurface,
            }}
          >
            <Typography
              variant="bodySm"
              style={{ color: reminderOffsets.length === 0 ? colors.primaryContrast : textColor }}
            >
              No reminders
            </Typography>
          </Pressable>
          {REMINDER_PRESETS.map(preset => {
            const selected = reminderOffsets.includes(preset.minutes);
            return (
              <Pressable
                key={preset.minutes}
                onPress={() => toggleReminderOffset(preset.minutes)}
                disabled={submitting || loading}
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: selected ? primaryColor : borderColor,
                  backgroundColor: selected ? primaryColor : bgSurface,
                }}
              >
                <Typography
                  variant="bodySm"
                  style={{ color: selected ? colors.primaryContrast : textColor }}
                >
                  {preset.label}
                </Typography>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={{ marginBottom: 14 }}>
        <MarkdownToolbar onAction={onAction} previewing={preview} />
      </View>
      {preview ? (
        <View style={{ borderWidth: 1, borderColor, backgroundColor: bgSurfaceAlt, padding: 16, borderRadius: 18, marginBottom: 16, maxHeight: 420 }}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <MarkdownRenderer content={description || '*Nothing to preview*'} />
          </ScrollView>
        </View>
      ) : (
        <TextInput
          ref={descRef}
          placeholder="Description (Markdown supported)"
          placeholderTextColor={textMuted}
          value={description}
          onChangeText={setDescription}
          multiline
          onSelectionChange={onSelectionChange}
          editable={!submitting && !loading}
          style={[baseInputStyle, { minHeight: 360, textAlignVertical: 'top', paddingTop: Platform.OS === 'ios' ? 18 : 16 }]}
        />
      )}
      <View style={{ flexDirection: 'row' }}>
        {onCancel && (
          <Pressable
            onPress={onCancel}
            disabled={submitting}
            style={{ paddingHorizontal: 20, paddingVertical: 14, borderRadius: 16, backgroundColor: bgSurfaceAlt, borderWidth: 1, borderColor, marginRight: 14 }}
          >
            <Typography style={{ color: textColor }}>Cancel</Typography>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={handleSubmit}
          disabled={submitting}
          style={{ paddingHorizontal: 26, paddingVertical: 14, borderRadius: 16, backgroundColor: primaryColor, opacity: submitting ? 0.75 : 1 }}
        >
          <Typography style={{ color: colors.primaryContrast, fontWeight: '600' }}>{submitting ? 'Saving…' : submitLabel}</Typography>
        </Pressable>
      </View>
    </View>
  );
}
