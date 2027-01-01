import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useQueryClient } from '@tanstack/react-query';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import QRScanner from './QRScanner';
import { markAttendanceQR } from '@/services/attendance';
import {
  invalidateAttendanceCaches,
  invalidateAttendanceInClient,
} from '@/services/cache/invalidate-attendance';
import { AttendanceResponse } from '@/schemas/attendance';
import { formatAttendanceError, isRegistrationCodeError } from '@/utils/attendance-errors';
import { useRouter } from 'expo-router';
import { useCourseRegistration } from '@/hooks/useCourseRegistration';
import { isRegistrationQr, registrationErrorMessage } from '@/utils/registration';

interface AttendanceScreenProps {
  onBack?: () => void;
}

export default function AttendanceScreen({ onBack }: AttendanceScreenProps) {
  const [showScanner, setShowScanner] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastAttendance, setLastAttendance] = useState<AttendanceResponse | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  const { colors } = useThemeTokens();
  const { token } = useAuth();
  const router = useRouter();
  const { register } = useCourseRegistration();
  const queryClient = useQueryClient();
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  const openCourseList = (title: string, message: string) => {
    Alert.alert(title, message, [
      { text: 'Close', style: 'cancel' },
      { text: 'Open courses', onPress: () => router.push('/(main)/hub/register-course') },
    ]);
  };

  /** The student scanned a course registration code here: register them instead. */
  const registerFromScan = async (qrCode: string) => {
    setIsProcessing(true);
    try {
      const { already_registered } = await register({ qr_code: qrCode });
      Alert.alert(
        already_registered ? 'Already registered' : 'Registered',
        already_registered
          ? 'You are already in this course. For attendance, scan the code shown in class.'
          : 'This was a course registration code. You can find the course in My Courses.'
      );
    } catch (error) {
      openCourseList('Not registered', registrationErrorMessage(error));
    } finally {
      setShowScanner(false);
      setIsProcessing(false);
    }
  };

  const handleQRScan = async (qrCode: string) => {
    if (!token) {
      Alert.alert('Error', 'You must be logged in to mark attendance');
      return;
    }
    if (isRegistrationQr(qrCode)) {
      await registerFromScan(qrCode);
      return;
    }

    setIsProcessing(true);
    try {
      const response = await markAttendanceQR(token, qrCode);
      invalidateAttendanceInClient(queryClient);
      setLastAttendance(response);
      setShowScanner(false);
      setShowSuccess(true);
      
      // Auto-hide success modal after 3 seconds
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      successTimerRef.current = setTimeout(() => {
        setShowSuccess(false);
      }, 3000);
      
    } catch (error: any) {
      setShowScanner(false);
      const { title, message } = formatAttendanceError(error);
      // An old printed course code: it names a course, not a run, so the student picks from the list.
      if (isRegistrationCodeError(error)) openCourseList(title, message);
      else Alert.alert(title, message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleStartScan = () => {
    setShowScanner(true);
  };

  const handleCloseScanner = () => {
    setShowScanner(false);
    setIsProcessing(false);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await invalidateAttendanceCaches(queryClient);
    } catch {
      // Refresh errors are surfaced by the consuming queries
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <ProfessionalHeader
        title="Attendance"
        subtitle="Scan a live class, event, or registration QR"
        icon="qr-code-outline"
        onBack={onBack}
      />

      {/* Main Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* High-contrast QR Scanner Card */}
        <View style={[styles.card, { backgroundColor: colors.surfaceElevated }]}>
          <LinearGradient
            colors={[colors.forest, colors.brandEmphasis]}
            style={styles.cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.cardContent}>
              <Ionicons name="qr-code" size={64} color="#FFFFFF" />
              <Text style={[styles.cardTitle, { color: '#FFFFFF' }]}>
                Scan QR Code
              </Text>
              <Text style={[styles.cardDescription, { color: 'rgba(255,255,255,0.88)' }]}>
                Scan the live QR code shown by staff to mark attendance, or a course registration QR to enroll
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Start scanning QR code"
                accessibilityState={{ disabled: isProcessing, busy: isProcessing }}
                style={[styles.scanButton, { backgroundColor: '#FFFFFF', minHeight: 48 }]}
                onPress={handleStartScan}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color={colors.forest} />
                ) : (
                  <>
                    <Ionicons name="camera" size={20} color={colors.forest} />
                    <Text style={[styles.scanButtonText, { color: colors.forest }]}>
                      Start Scanning
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>

        {/* Last Attendance */}
        {lastAttendance && (
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="checkmark-circle" size={24} color="#00D4AA" />
              <Text style={[styles.cardHeaderText, { color: colors.primary }]}>
                Recently Marked
              </Text>
            </View>
            <View style={styles.attendanceInfo}>
              <Text style={[styles.attendanceLabel, { color: colors.textSubtle }]}>
                {lastAttendance.course_id ? 'Course' : 'Event'}
              </Text>
              <Text style={[styles.attendanceValue, { color: colors.primary }]}>
                {lastAttendance.course_id || lastAttendance.event_id}
              </Text>
              <Text style={[styles.attendanceLabel, { color: colors.textSubtle }]}>
                Marked at
              </Text>
              <Text style={[styles.attendanceValue, { color: colors.primary }]}>
                {lastAttendance.timestamp.toLocaleString()}
              </Text>
            </View>
          </View>
        )}

        {/* Instructions */}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.instructionsTitle, { color: colors.primary }]}>
            How to use
          </Text>
          <View style={styles.instructionsList}>
            <View style={styles.instructionItem}>
              <Ionicons name="ellipse" size={6} color={colors.textSubtle} />
              <Text style={[styles.instructionText, { color: colors.textSubtle }]}>
                Tap "Start Scanning" to open the camera
              </Text>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="ellipse" size={6} color={colors.textSubtle} />
              <Text style={[styles.instructionText, { color: colors.textSubtle }]}>
                Point your camera at the QR code displayed by your instructor
              </Text>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="ellipse" size={6} color={colors.textSubtle} />
              <Text style={[styles.instructionText, { color: colors.textSubtle }]}>
                Your attendance will be automatically recorded when the code is scanned
              </Text>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="ellipse" size={6} color={colors.textSubtle} />
              <Text style={[styles.instructionText, { color: colors.textSubtle }]}>
                Attendance QR codes rotate every ~20 seconds — scan the live screen shown by staff. Course registration codes start with &quot;run:&quot;.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* QR Scanner Modal */}
      <Modal
        visible={showScanner}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={handleCloseScanner}
      >
        <QRScanner
          onScan={handleQRScan}
          onClose={handleCloseScanner}
          isScanning={!isProcessing}
        />
      </Modal>

      {/* Success Modal */}
      <Modal
        visible={showSuccess}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSuccess(false)}
      >
        <View style={styles.successOverlay}>
          <View style={[styles.successModal, { backgroundColor: colors.surface }]}>
            <Ionicons name="checkmark-circle" size={64} color="#00D4AA" />
            <Text style={[styles.successTitle, { color: colors.primary }]}>
              Attendance Marked!
            </Text>
            <Text style={[styles.successMessage, { color: colors.textSubtle }]}>
              Your attendance has been successfully recorded
            </Text>
            <TouchableOpacity
              style={styles.successButton}
              onPress={() => setShowSuccess(false)}
            >
              <Text style={[styles.successButtonText, { color: colors.accent }]}>
                Done
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  card: {
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardGradient: {
    borderRadius: 16,
    padding: 32,
  },
  cardContent: {
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 12,
  },
  cardDescription: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  scanButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 16,
    gap: 12,
  },
  cardHeaderText: {
    fontSize: 18,
    fontWeight: '600',
  },
  attendanceInfo: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  attendanceLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  attendanceValue: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    padding: 20,
    paddingBottom: 16,
  },
  instructionsList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  instructionText: {
    fontSize: 16,
    flex: 1,
    lineHeight: 24,
  },
  // Success Modal
  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  successModal: {
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    minWidth: 280,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  successMessage: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  successButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  successButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});