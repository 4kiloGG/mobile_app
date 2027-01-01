import React, { useEffect, useState } from 'react';
import { Platform, View, TextInput, Pressable, Modal } from 'react-native';
// Requires dependency: @react-native-community/datetimepicker
import DateTimePicker, { AndroidNativeProps, IOSNativeProps, WindowsNativeProps, DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '../primitives/Typography';
import { toLocalISOString, isValidISODateTime } from '@/utils/datetime';
import { useColor } from '@/hooks/useColor';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface Props {
  label?: string;
  value: string;
  onChange: (iso: string) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  required?: boolean;
  error?: string | null;
  disabled?: boolean;
  mode?: 'datetime' | 'date' | 'time';
}

/** Stored times come back in UTC with seconds; the field shows them as local time. */
function toFieldText(value: string): string {
  return /(Z|[+-]\d{2}:?\d{2})$/.test(value) && !isNaN(new Date(value).getTime()) ? toLocalISOString(new Date(value)) : value;
}

const PARTS: Record<'datetime' | 'date' | 'time', Intl.DateTimeFormatOptions> = {
  date: { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' },
  time: { hour: 'numeric', minute: '2-digit' },
  datetime: { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' },
};

// On phones the whole box opens the native picker; on the web it is a text field.
export const DateTimeField: React.FC<Props> = ({ label, value, onChange, minimumDate, maximumDate, required, error, disabled, mode = 'datetime' }) => {
  const [showPicker, setShowPicker] = useState(false); // iOS unified / Android single picker visible flag
  const [androidPhase, setAndroidPhase] = useState<'none' | 'date' | 'time'>('none');
  const [internal, setInternal] = useState(() => toFieldText(value));
  useEffect(() => {
    setInternal(toFieldText(value));
  }, [value]);
  const outline = useColor('outline').color;
  const surface = useColor('surface').color;
  const text = useColor('text').color;
  const { colors } = useThemeTokens();
  const danger = colors.statusError;
  const shown = internal && !isNaN(new Date(internal).getTime()) ? new Date(internal).toLocaleString([], PARTS[mode]) : '';
  const box = { backgroundColor: surface, borderColor: error ? danger : outline, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48 };

  const open = () => {
    if (disabled) return;
    if (Platform.OS === 'android') {
      if (mode === 'datetime') {
        setAndroidPhase('date');
      } else {
        setAndroidPhase(mode === 'time' ? 'time' : 'date');
      }
    } else {
      setShowPicker(true);
    }
  };
  const close = () => setShowPicker(false);
  const save = (d: Date) => { const iso = toLocalISOString(d); setInternal(iso); onChange(iso); };

  const parseDate = (v: string): Date => (v && !isNaN(new Date(v).getTime())) ? new Date(v) : new Date();
  const currentDate = parseDate(value || internal);

  // Merge selected parts into ISO (only adjusts date or time depending on phase)
  const mergeDateTime = (base: Date, next: Date, part: 'date' | 'time') => {
    const d = new Date(base.getTime());
    if (part === 'date') {
      d.setFullYear(next.getFullYear(), next.getMonth(), next.getDate());
    } else {
      d.setHours(next.getHours(), next.getMinutes(), 0, 0);
    }
    return d;
  };

  return (
    <View style={{ marginBottom: 14 }}>
      {label && <Typography variant="bodySm" style={{ marginBottom: 4 }}>{label}{required && ' *'}</Typography>}
      {Platform.OS === 'web' ? (
        <TextInput
          accessibilityLabel={label ?? 'Date and time'}
          value={internal}
          onChangeText={(txt) => {
            setInternal(txt);
            if (!txt.trim()) {
              onChange('');
            } else if (isValidISODateTime(txt)) {
              onChange(txt);
            }
          }}
          placeholder="YYYY-MM-DDTHH:MM"
          placeholderTextColor={colors.textMuted}
          editable={!disabled}
          style={[box, { fontSize: 14, color: text }]}
        />
      ) : (
        <Pressable
          onPress={open}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`${label ?? 'Date and time'}: ${shown || 'not set'}`}
          accessibilityHint="Opens the date and time picker"
          style={[box, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', opacity: disabled ? 0.6 : 1 }]}
        >
          <Typography variant="bodySm" style={{ color: shown ? text : colors.textMuted }}>{shown || 'Tap to choose'}</Typography>
          <Ionicons name="calendar-outline" size={20} color={colors.textMuted} />
        </Pressable>
      )}
      {error && <Typography variant="bodySmMuted" style={{ color: danger, marginTop:4 }}>{error}</Typography>}
      {/* iOS unified picker */}
      {showPicker && Platform.OS === 'ios' && (
        <Modal transparent animationType="slide" onRequestClose={close}>
          <Pressable style={{ flex:1, backgroundColor:'rgba(0,0,0,0.4)', justifyContent:'flex-end' }} onPress={close}>
            <View style={{ backgroundColor: surface, padding:12 }}>
              <DateTimePicker
                mode={mode === 'time' ? 'time' : mode === 'date' ? 'date' : 'datetime'}
                value={currentDate}
                onChange={(_e: DateTimePickerEvent, d?: Date) => { if (d) save(d); }}
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                display="spinner"
              />
              <Pressable style={{ alignSelf:'flex-end', paddingHorizontal:16, paddingVertical:8 }} accessibilityRole="button" onPress={() => { if (!internal) save(currentDate); close(); }}>
                <Typography style={{ color: text }}>Done</Typography>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      )}
      {/* Android phased pickers */}
      {Platform.OS === 'android' && androidPhase !== 'none' && (
        <DateTimePicker
          mode={androidPhase === 'time' ? 'time' : 'date'}
          value={currentDate}
          onChange={(e: DateTimePickerEvent, d?: Date) => {
            if (e.type === 'dismissed') { setAndroidPhase('none'); return; }
            if (!d) return;
            if (mode === 'datetime') {
              if (androidPhase === 'date') {
                // Merge date part then show time picker
                const merged = mergeDateTime(currentDate, d, 'date');
                const iso = toLocalISOString(merged);
                setInternal(iso); onChange(iso);
                setAndroidPhase('time');
                return;
              } else {
                const merged = mergeDateTime(currentDate, d, 'time');
                const iso = toLocalISOString(merged);
                setInternal(iso); onChange(iso); setAndroidPhase('none');
                return;
              }
            } else {
              const iso = toLocalISOString(d);
              setInternal(iso); onChange(iso);
              setAndroidPhase('none');
            }
          }}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      )}
    </View>
  );
};

export default DateTimeField;