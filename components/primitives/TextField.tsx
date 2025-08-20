import React from 'react';
import { TextInput, View, Text, TextInputProps } from 'react-native';
import clsx from 'clsx';

export interface TextFieldProps extends Omit<TextInputProps, 'onChange'> {
  label?: string;
  error?: string;
  containerClassName?: string;
  inputClassName?: string;
}

export const TextField: React.FC<TextFieldProps> = ({
  label,
  error,
  containerClassName,
  inputClassName,
  ...rest
}) => {
  return (
    <View className={clsx('w-full mb-4', containerClassName)}>
      {label && <Text className="text-xs font-inter-semibold text-charcoal/70 mb-1">{label}</Text>}
      <TextInput
        className={clsx('input', error && 'border-red-500', inputClassName)}
        placeholderTextColor="#7b7f85"
        {...rest}
      />
      {error && <Text className="text-[11px] text-red-600 mt-1 font-inter">{error}</Text>}
    </View>
  );
};

export default TextField;
