import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  Modal,
  Animated,
  ActivityIndicator,
  ScrollView,
  RefreshControl 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import QRScanner from './QRScanner';
import { markAttendanceQR } from '@/services/attendance';
import { AttendanceResponse } from '@/schemas/attendance';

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
  const { token, user } = useAuth();
  const insets = useSafeAreaInsets();

  const handleQRScan = async (qrCode: string) => {
    if (!token) {
      Alert.alert('Error', 'You must be logged in to mark attendance');
      return;
    }

    setIsProcessing(true);
    try {
      const response = await markAttendanceQR(token, qrCode);
      setLastAttendance(response);
      setShowScanner(false);
      setShowSuccess(true);
      
      // Auto-hide success modal after 3 seconds
      setTimeout(() => {
        setShowSuccess(false);
      }, 3000);
      
    } catch (error: any) {
      setShowScanner(false);
      
      // Handle specific error cases
      const errorMessage = error.message || 'Failed to mark attendance';
      
      if (errorMessage.includes('invalid_qr_payload')) {
        Alert.alert('Invalid QR Code', 'This QR code is not valid for attendance tracking.');
      } else if (errorMessage.includes('not_found')) {
        Alert.alert('Not Found', 'The course or event associated with this QR code was not found.');
      } else if (errorMessage.includes('student_profile_not_found')) {
        Alert.alert('Profile Error', 'Student profile not found. Please complete your profile first.');
      } else if (errorMessage.includes('duplicate')) {
        Alert.alert('Already Marked', 'Your attendance has already been recorded for this session.');
      } else {
        Alert.alert('Error', errorMessage);
      }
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
    
    // Simulate refresh action - you can add actual data loading here
    // For example, reload attendance history, user data, etc.
    try {
      // Add any refresh logic here, such as:
      // - Reload user profile
      // - Refresh attendance history
      // - Clear any cached data
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate network request
    } catch (error) {
      console.log('Refresh failed:', error);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        {onBack && (
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Ionicons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
        )}
        <Text style={[styles.headerTitle, { color: colors.primary }]}>Attendance</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Main Content */}
      <ScrollView 
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.accent]}
            tintColor={colors.accent}
          />
        }
      >
        {/* QR Scanner Card */}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <LinearGradient
            colors={[colors.accent, colors.primaryHover]}
            style={styles.cardGradient}
          >
            <View style={styles.cardContent}>
              <Ionicons name="qr-code" size={64} color={colors.surface} />
              <Text style={[styles.cardTitle, { color: colors.surface }]}>
                Scan QR Code
              </Text>
              <Text style={[styles.cardDescription, { color: colors.surface }]}>
                Scan the QR code provided by your instructor to mark your attendance
              </Text>
              <TouchableOpacity
                style={[styles.scanButton, { backgroundColor: colors.surface }]}
                onPress={handleStartScan}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color={colors.accent} />
                ) : (
                  <>
                    <Ionicons name="camera" size={20} color={colors.accent} />
                    <Text style={[styles.scanButtonText, { color: colors.accent }]}>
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
                QR codes should be in format: "course:123" or "event:456"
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