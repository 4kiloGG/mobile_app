import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  Pressable,
  Alert,
  Share,
  Image,
  StyleSheet,
  AppState,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { generateEventQR, generateOfferingQR } from '@/services/attendance';
import type { QRCodeResponse } from '@/schemas/attendance';

const REFRESH_BUFFER_MS = 4000;
const RETRY_DELAY_MS = 3000;
const FALLBACK_REFRESH_MS = 15000;

interface QRCodeGeneratorProps {
  visible: boolean;
  onClose: () => void;
  targetType: 'event' | 'offering';
  targetId: string;
  targetTitle: string;
  token: string;
}

export default function QRCodeGenerator({
  visible,
  onClose,
  targetType,
  targetId,
  targetTitle,
  token,
}: QRCodeGeneratorProps) {
  const { colors } = useThemeTokens();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [qrData, setQrData] = useState<QRCodeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);
  const visibleRef = useRef(visible);
  const qrDataRef = useRef<QRCodeResponse | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expireTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchQRRef = useRef<(opts?: { silent?: boolean }) => Promise<void>>(async () => {});

  const clearRefreshTimer = useCallback(() => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
  }, []);

  const clearExpireTimer = useCallback(() => {
    if (expireTimerRef.current) {
      clearTimeout(expireTimerRef.current);
      expireTimerRef.current = null;
    }
  }, []);

  const clearTimers = useCallback(() => {
    clearRefreshTimer();
    clearExpireTimer();
  }, [clearRefreshTimer, clearExpireTimer]);

  const setCurrentQR = useCallback((next: QRCodeResponse | null) => {
    qrDataRef.current = next;
    setQrData(next);
  }, []);

  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
      clearTimers();
    };
  }, [clearTimers]);

  /** Refetch before expiry, or retry after a failure. */
  const scheduleRefresh = useCallback(
    (delayMs: number) => {
      clearRefreshTimer();
      refreshTimerRef.current = setTimeout(() => {
        refreshTimerRef.current = null;
        if (!mountedRef.current || !visibleRef.current) return;
        const current = qrDataRef.current;
        if (current) {
          const expiresMs = new Date(current.expires_at).getTime();
          if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) setCurrentQR(null);
        }
        void fetchQRRef.current({ silent: Boolean(qrDataRef.current) });
      }, Math.max(0, delayMs));
    },
    [clearRefreshTimer, setCurrentQR]
  );

  const scheduleCodeTimers = useCallback(
    (response: QRCodeResponse) => {
      const expiresMs = new Date(response.expires_at).getTime();
      const delayMs = Number.isFinite(expiresMs)
        ? Math.max(1000, expiresMs - REFRESH_BUFFER_MS - Date.now())
        : FALLBACK_REFRESH_MS;
      scheduleRefresh(delayMs);

      // Hide the code on its expiry even if the refresh request fails.
      clearExpireTimer();
      if (Number.isFinite(expiresMs)) {
        expireTimerRef.current = setTimeout(() => {
          expireTimerRef.current = null;
          if (!mountedRef.current) return;
          const current = qrDataRef.current;
          if (current && new Date(current.expires_at).getTime() <= Date.now()) {
            setCurrentQR(null);
          }
        }, Math.max(0, expiresMs - Date.now()));
      }
    },
    [clearExpireTimer, scheduleRefresh, setCurrentQR]
  );

  const fetchQR = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      if (!targetId || !token) return;
      const reqId = ++requestIdRef.current;
      clearRefreshTimer();
      if (opts.silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setError(null);
      }

      try {
        const response =
          targetType === 'event'
            ? await generateEventQR(targetId, token)
            : await generateOfferingQR(targetId, token);

        if (!mountedRef.current || requestIdRef.current !== reqId) return;
        const expiresMs = new Date(response.expires_at).getTime();
        if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
          throw new Error('Received an expired QR code');
        }
        setCurrentQR(response);
        setError(null);
        scheduleCodeTimers(response);
      } catch (err: any) {
        if (!mountedRef.current || requestIdRef.current !== reqId) return;
        // Never leave an expired code on screen while retrying.
        const current = qrDataRef.current;
        if (current) {
          const expiresMs = new Date(current.expires_at).getTime();
          if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) setCurrentQR(null);
        }
        setError(err?.message || 'Failed to generate QR code');
        scheduleRefresh(RETRY_DELAY_MS);
      } finally {
        if (mountedRef.current && requestIdRef.current === reqId) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [targetId, targetType, token, clearRefreshTimer, setCurrentQR, scheduleCodeTimers, scheduleRefresh]
  );

  useEffect(() => {
    fetchQRRef.current = fetchQR;
  }, [fetchQR]);

  // Auto-fetch when the modal opens; cancel pending timers/requests and clear stale codes when closed or target changes
  useEffect(() => {
    if (!visible) {
      requestIdRef.current += 1;
      clearTimers();
      setCurrentQR(null);
      setSecondsLeft(null);
      return;
    }
    setCurrentQR(null);
    void fetchQRRef.current({ silent: false });
    return () => {
      requestIdRef.current += 1;
      clearTimers();
    };
  }, [visible, targetId, targetType, token, clearTimers, setCurrentQR]);

  // A phone coming back from the background may have slept through the refresh timer.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState !== 'active' || !visibleRef.current || !mountedRef.current) return;
      const current = qrDataRef.current;
      if (current) {
        const expiresMs = new Date(current.expires_at).getTime();
        if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) setCurrentQR(null);
      }
      void fetchQRRef.current({ silent: Boolean(qrDataRef.current) });
    });
    return () => {
      subscription?.remove?.();
    };
  }, [setCurrentQR]);

  // Live countdown to the current code's expiry
  useEffect(() => {
    if (!visible || !qrData?.expires_at) {
      setSecondsLeft(null);
      return;
    }
    const expiresMs = new Date(qrData.expires_at).getTime();
    if (!Number.isFinite(expiresMs)) {
      setSecondsLeft(null);
      return;
    }
    const updateCountdown = () => {
      setSecondsLeft(Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000)));
    };
    updateCountdown();
    const countdownInterval = setInterval(updateCountdown, 1000);
    return () => clearInterval(countdownInterval);
  }, [visible, qrData?.expires_at]);

  const expiresMs = qrData ? new Date(qrData.expires_at).getTime() : NaN;
  const liveQrData =
    qrData && Number.isFinite(expiresMs) && expiresMs > Date.now() ? qrData : null;

  const shareQR = async () => {
    if (!liveQrData) return;

    try {
      const base64Data = liveQrData.qr_code;
      const fileUri = `${FileSystem.documentDirectory}qr_code_${targetType}_${targetId}.png`;

      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'image/png',
          dialogTitle: `${targetTitle} - Attendance QR Code`,
        });
      } else {
        await Share.share({
          message: `QR Code for ${targetTitle}\n\nScan this code to mark attendance!\nPayload: ${liveQrData.payload}`,
          title: `${targetTitle} - Attendance QR Code`,
        });
      }
    } catch (err) {
      console.log('Share failed:', err);
      Alert.alert('Share Failed', 'Could not share the QR code. Please try again.');
    }
  };

  const downloadQR = async () => {
    if (!liveQrData) return;

    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'We need permission to save images to your photo library.',
          [{ text: 'OK' }]
        );
        return;
      }

      const base64Data = liveQrData.qr_code;
      const fileUri = `${FileSystem.documentDirectory}qr_code_${targetType}_${targetId}_${Date.now()}.png`;

      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const asset = await MediaLibrary.createAssetAsync(fileUri);
      await MediaLibrary.createAlbumAsync('QR Codes', asset, false);

      Alert.alert(
        'Saved Successfully!',
        'QR code has been saved to your photo library.',
        [{ text: 'OK' }]
      );
    } catch (err) {
      console.log('Save failed:', err);
      Alert.alert(
        'Save Failed',
        'Could not save the QR code to your photo library. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleClose = () => {
    requestIdRef.current += 1;
    clearTimers();
    setCurrentQR(null);
    setError(null);
    setSecondsLeft(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        <LinearGradient
          colors={[colors.accent, colors.primaryHover]}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <Ionicons
                name={targetType === 'event' ? 'calendar' : 'calendar-outline'}
                size={24}
                color={colors.surface}
              />
              <Text style={[styles.headerTitle, { color: colors.surface }]}>
                QR Generator
              </Text>
            </View>
            <Pressable onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.surface} />
            </Pressable>
          </View>
        </LinearGradient>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          <Card style={[styles.targetCard, { backgroundColor: colors.surface }]}>
            <View style={styles.targetHeader}>
              <View style={[styles.iconContainer, { backgroundColor: colors.accentBlue + '20' }]}>
                <Ionicons
                  name={targetType === 'event' ? 'calendar' : 'calendar-outline'}
                  size={20}
                  color={colors.accentBlue}
                />
              </View>
              <View style={styles.targetInfo}>
                <Text style={[styles.targetType, { color: colors.primary }]}>
                  {targetType === 'event' ? 'Event' : 'Offering'}
                </Text>
                <Text style={[styles.targetTitle, { color: colors.charcoal }]}>
                  {targetTitle}
                </Text>
                <Text style={[styles.targetId, { color: colors.textMuted }]}>
                  ID: {targetId}
                </Text>
              </View>
            </View>
          </Card>

          {!liveQrData && !error && (
            <Card style={[styles.generateCard, { backgroundColor: colors.surface }]}>
              <View style={styles.generateContent}>
                <View style={[styles.qrPlaceholder, { backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle }]}>
                  <Ionicons name="qr-code" size={64} color={colors.textMuted} />
                  <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
                    {loading ? 'Generating QR code…' : 'QR Code will appear here'}
                  </Text>
                </View>

                <Text style={[styles.description, { color: colors.textMuted }]}>
                  Generate a rotating QR code that students can scan to mark their attendance for this {targetType}.
                </Text>

                <Button
                  title={loading ? 'Generating...' : 'Generate QR Code'}
                  onPress={() => void fetchQR({ silent: false })}
                  loading={loading}
                  disabled={loading}
                  style={styles.generateButton}
                />
              </View>
            </Card>
          )}

          {error && !liveQrData && (
            <Card style={[styles.errorCard, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
              <View style={styles.errorContent}>
                <Ionicons name="alert-circle" size={48} color={colors.danger} />
                <Text style={[styles.errorTitle, { color: colors.danger }]}>
                  Generation Failed
                </Text>
                <Text style={[styles.errorMessage, { color: colors.textMuted }]}>
                  {error}
                </Text>
                <Button
                  title="Try Again"
                  onPress={() => void fetchQR({ silent: false })}
                  variant="outline"
                  style={styles.retryButton}
                />
              </View>
            </Card>
          )}

          {liveQrData && (
            <Card style={[styles.successCard, { backgroundColor: colors.surface }]}>
              <View style={styles.successHeader}>
                <Ionicons name="checkmark-circle" size={24} color={colors.accentGreen} />
                <Text style={[styles.successTitle, { color: colors.accentGreen }]}>
                  Live QR Code
                </Text>
                <Text style={[styles.countdownText, { color: colors.textMuted }]}>
                  {refreshing
                    ? 'Refreshing…'
                    : error
                      ? 'Retrying…'
                      : secondsLeft !== null
                        ? `Refreshes in ${secondsLeft}s`
                        : 'Auto-refreshing'}
                </Text>
              </View>

              <View style={[styles.qrContainer, { backgroundColor: colors.bg }]}>
                <Image
                  source={{ uri: `data:image/png;base64,${liveQrData.qr_code}` }}
                  style={styles.qrImage}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.qrInfo}>
                <Text style={[styles.payloadLabel, { color: colors.textMuted }]}>
                  Payload:
                </Text>
                <Text style={[styles.payloadValue, { color: colors.charcoal }]}>
                  {liveQrData.payload}
                </Text>
              </View>

              <View style={styles.actionButtons}>
                <Button
                  title={refreshing ? 'Refreshing…' : 'Refresh Now'}
                  onPress={() => void fetchQR({ silent: true })}
                  variant="outline"
                  disabled={refreshing}
                  style={styles.actionButton}
                />
                <Button
                  title="Share QR Code"
                  onPress={shareQR}
                  variant="outline"
                  style={styles.actionButton}
                />
              </View>

              <Button
                title="Save Image"
                onPress={downloadQR}
                style={styles.saveButton}
              />

              <View style={[styles.instructions, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={[styles.instructionsTitle, { color: colors.primary }]}>
                  How to use:
                </Text>
                <Text style={[styles.instructionsText, { color: colors.textMuted }]}>
                  1. Keep this screen open while students check in{'\n'}
                  2. The QR code automatically refreshes before it expires{'\n'}
                  3. Students scan the live code from My Hub{'\n'}
                  4. Attendance is automatically marked!
                </Text>
              </View>
            </Card>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginLeft: 12,
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  targetCard: {
    marginBottom: 20,
    padding: 16,
    borderRadius: 16,
  },
  targetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  targetInfo: {
    flex: 1,
  },
  targetType: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  targetTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 4,
  },
  targetId: {
    fontSize: 12,
    marginTop: 2,
  },
  generateCard: {
    padding: 24,
    borderRadius: 16,
    marginBottom: 20,
  },
  generateContent: {
    alignItems: 'center',
  },
  qrPlaceholder: {
    width: 200,
    height: 200,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  placeholderText: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  generateButton: {
    minWidth: 160,
  },
  errorCard: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  errorContent: {
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    minWidth: 120,
  },
  successCard: {
    padding: 24,
    borderRadius: 16,
    marginBottom: 20,
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  countdownText: {
    fontSize: 13,
    fontWeight: '600',
  },
  qrContainer: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  qrImage: {
    width: 250,
    height: 250,
  },
  qrInfo: {
    marginBottom: 20,
  },
  payloadLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  payloadValue: {
    fontSize: 16,
    fontFamily: 'monospace',
    padding: 12,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  actionButton: {
    flex: 1,
  },
  saveButton: {
    marginBottom: 20,
  },
  instructions: {
    padding: 16,
    borderRadius: 12,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 14,
    lineHeight: 20,
  },
});
