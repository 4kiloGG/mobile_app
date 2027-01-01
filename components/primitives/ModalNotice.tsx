import React from 'react';
import { Modal, View, Pressable } from 'react-native';
import { Typography } from './Typography';
import Button from './Button';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface ModalNoticeProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm?: () => void;
  onClose?: () => void;
}

export const ModalNotice: React.FC<ModalNoticeProps> = ({ open, title, message, confirmLabel = 'OK', onConfirm, onClose }) => {
  const { colors } = useThemeTokens();
  return (
    <Modal transparent visible={open} animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/40 items-center justify-center px-6">
        <View className="w-full max-w-md rounded-2xl p-6 shadow-2xl border border-lemongrass/30" style={{ backgroundColor: colors.surfaceElevated }}>
          <Typography variant="headingLg" className="mb-2 text-center">{title}</Typography>
          <Typography variant="bodySmMuted" className="text-center mb-6">{message}</Typography>
          <Button title={confirmLabel} onPress={onConfirm || onClose} style={{ width: '100%' }} />
          {onClose && !onConfirm && (
            <Pressable onPress={onClose} className="mt-3">
              <Typography variant="bodySm" className="text-center font-inter-semibold" style={{ color: colors.primary }}>Close</Typography>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default ModalNotice;
