import React from 'react';
import { Modal, View, Text, Pressable } from 'react-native';
import { Typography } from './Typography';
import Button from './Button';

interface ModalNoticeProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm?: () => void;
  onClose?: () => void;
}

export const ModalNotice: React.FC<ModalNoticeProps> = ({ open, title, message, confirmLabel = 'OK', onConfirm, onClose }) => {
  return (
    <Modal transparent visible={open} animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/40 items-center justify-center px-6">
        <View className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-lemongrass/30">
          <Typography variant="headingLg" className="mb-2 text-center">{title}</Typography>
          <Text className="text-center text-charcoal/70 font-inter mb-6">{message}</Text>
          <Button title={confirmLabel} onPress={onConfirm || onClose} style={{ width: '100%' }} />
          {onClose && !onConfirm && (
            <Pressable onPress={onClose} className="mt-3">
              <Text className="text-center text-forest font-inter-semibold text-sm">Close</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default ModalNotice;
