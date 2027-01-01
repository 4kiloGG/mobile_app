import React, { useState } from 'react';
import { View, Text, Pressable, Modal, FlatList } from 'react-native';
import clsx from 'clsx';

import { useThemeTokens } from '@/contexts/ThemeContext';

export interface SelectOption<T extends string = string> { label: string; value: T }

interface SelectProps<T extends string = string> {
  label?: string;
  placeholder?: string;
  value?: T | null;
  options: ReadonlyArray<SelectOption<T>>;
  onChange: (val: T) => void;
  error?: string;
  className?: string;
}

export function Select<T extends string = string>({ label, placeholder='Select...', value, options, onChange, error, className }: SelectProps<T>) {
  const { colors } = useThemeTokens();
  const [open, setOpen] = useState(false);
  const active = options.find(o => o.value === value);
  return (
    <View className={clsx('mb-4', className)}>
      {label && <Text className="text-[12px] font-inter-semibold mb-1" style={{ color: colors.textMuted }}>{label}</Text>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label ?? placeholder}${active ? `: ${active.label}` : ''}`}
        onPress={() => setOpen(true)}
        className="rounded-xl border px-4 py-3"
        style={{ backgroundColor: colors.surface, borderColor: error ? colors.statusError : colors.borderSubtle }}
      >
        <Text className="text-[15px] font-inter-medium" style={{ color: active ? colors.charcoal : colors.textPlaceholder }}>{active ? active.label : placeholder}</Text>
      </Pressable>
      {error && <Text className="text-[11px] mt-1" style={{ color: colors.statusError }}>{error}</Text>}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 bg-black/40" onPress={() => setOpen(false)}>
          <View className="mt-auto rounded-t-3xl p-4 max-h-[60%]" style={{ backgroundColor: colors.surface }}>
            <View className="h-1 w-10 bg-lemongrass/40 self-center rounded-full mb-3" />
            <FlatList
              data={options as SelectOption<T>[]}
              keyExtractor={o => o.value}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => { onChange(item.value); setOpen(false); }}
                  className="py-3 px-2 border-b"
                  style={{ borderBottomColor: colors.borderSubtle }}
                >
                  <Text className="text-[15px] font-inter-medium" style={{ color: item.value === value ? colors.primary : colors.charcoal }}>{item.label}</Text>
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

export default Select;
