import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { Animated, StyleSheet, Dimensions } from 'react-native';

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
  const bg = type === 'error' ? '#dc2626' : type === 'success' ? '#16a34a' : '#334155';
  return (
    <Animated.View style={[styles.container, { backgroundColor: bg }]}> 
      {/* Simple; could animate in/out */}
      <Animated.Text style={styles.text}>{text}</Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', bottom: 32, left: 24, right: 24, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 8, elevation: 4 },
  text: { color: 'white', fontSize: 14 }
});
