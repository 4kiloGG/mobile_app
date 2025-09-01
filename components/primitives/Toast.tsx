import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface ToastMessage { id: number; text: string; type?: 'info' | 'error' | 'success'; }
interface ToastContextType { show: (text: string, type?: ToastMessage['type']) => void; }

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const show = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = Date.now() + Math.random();
    setMessages(m => [...m, { id, text, type }]);
    setTimeout(() => setMessages(m => m.filter(x => x.id !== id)), 3500);
  }, []);
  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {messages.map(m => <Toast key={m.id} text={m.text} type={m.type} />)}
    </ToastContext.Provider>
  );
}

export function useToast() { const ctx = useContext(ToastContext); if (!ctx) throw new Error('useToast outside provider'); return ctx; }

function Toast({ text, type }: { text: string; type?: ToastMessage['type'] }) {
  const { colors } = useThemeTokens();
  const bg = type === 'error' ? colors.statusError : type === 'success' ? colors.statusSuccess : colors.statusInfo;
  return (
    <Animated.View style={[styles.container, { backgroundColor: bg }]}> 
      <Animated.Text style={styles.text}>{text}</Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', bottom: 32, left: 24, right: 24, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 8, elevation: 4 },
  text: { color: 'white', fontSize: 14 }
});
