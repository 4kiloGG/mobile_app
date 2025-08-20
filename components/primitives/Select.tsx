import React, { useState } from 'react';
import { View, Text, Pressable, Modal, FlatList } from 'react-native';
import clsx from 'clsx';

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
  const [open, setOpen] = useState(false);
  const active = options.find(o => o.value === value);
  return (
    <View className={clsx('mb-4', className)}>
      {label && <Text className="text-[12px] font-inter-semibold text-forest mb-1">{label}</Text>}
      <Pressable onPress={() => setOpen(true)} className={clsx('rounded-xl border px-4 py-3', error ? 'border-red-500' : 'border-lemongrass/40 bg-white')}>
        <Text className={clsx('text-[15px] font-inter-medium', !active && 'text-neutral-400')}>{active ? active.label : placeholder}</Text>
      </Pressable>
      {error && <Text className="text-red-500 text-[11px] mt-1">{error}</Text>}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 bg-black/40" onPress={() => setOpen(false)}>
          <View className="mt-auto bg-white rounded-t-3xl p-4 max-h-[60%]">
            <View className="h-1 w-10 bg-lemongrass/40 self-center rounded-full mb-3" />
            <FlatList
              data={options as SelectOption<T>[]}
              keyExtractor={o => o.value}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => { onChange(item.value); setOpen(false); }}
                  className="py-3 px-2 border-b border-neutral-100"
                >
                  <Text className={clsx('text-[15px] font-inter-medium', item.value === value && 'text-forest')}>{item.label}</Text>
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
