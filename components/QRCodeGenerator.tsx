import React, { useState } from 'react';
import { 
  View, 
  Text, 
  Modal, 
  ScrollView, 
  Pressable, 
  Alert, 
  Share, 
  Image, 
  ActivityIndicator,
  StyleSheet,
  Platform 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { generateCourseQR, generateEventQR, generateOfferingQR } from '@/services/attendance';
import type { QRCodeResponse } from '@/schemas/attendance';

interface QRCodeGeneratorProps {
  visible: boolean;
  onClose: () => void;
  targetType: 'course' | 'event' | 'offering';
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
  token 
}: QRCodeGeneratorProps) {
  const { colors } = useThemeTokens();
  const [loading, setLoading] = useState(false);
  const [qrData, setQrData] = useState<QRCodeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generateQR = async () => {
    if (!targetId || !token) return;
    
    setLoading(true);
    setError(null);
    
    try {
      let response: QRCodeResponse;
      if (targetType === 'course') {
        response = await generateCourseQR(targetId, token);
      } else if (targetType === 'event') {
        response = await generateEventQR(targetId, token);
      } else {
        response = await generateOfferingQR(targetId, token);
      }
      setQrData(response);
    } catch (err: any) {
      setError(err?.message || 'Failed to generate QR code');
    } finally {
      setLoading(false);
    }
  };

  const shareQR = async () => {
    if (!qrData) return;
    
    try {
      // Create a temporary file with the QR code image
      const base64Data = qrData.qr_code;
      const fileUri = `${FileSystem.documentDirectory}qr_code_${targetType}_${targetId}.png`;
      
      // Write the base64 image data to a file
      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      // Check if sharing is available
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'image/png',
          dialogTitle: `${targetTitle} - Attendance QR Code`,
        });
      } else {
        // Fallback to text sharing if image sharing is not available
        await Share.share({
          message: `QR Code for ${targetTitle}\n\nScan this code to mark attendance!\nPayload: ${qrData.payload}`,
          title: `${targetTitle} - Attendance QR Code`,
        });
      }
    } catch (err) {
      console.log('Share failed:', err);
      Alert.alert('Share Failed', 'Could not share the QR code. Please try again.');
    }
  };

  const downloadQR = async () => {
    if (!qrData) return;
    
    try {
      // Request permissions
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'We need permission to save images to your photo library.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Create a temporary file with the QR code image
      const base64Data = qrData.qr_code;
      const fileUri = `${FileSystem.documentDirectory}qr_code_${targetType}_${targetId}_${Date.now()}.png`;
      
      // Write the base64 image data to a file
      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      // Save to media library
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
    setQrData(null);
    setError(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        
        {/* Header with Gradient */}
        <LinearGradient
          colors={[colors.accent, colors.primaryHover]}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <Ionicons 
                name={targetType === 'course' ? 'school' : (targetType === 'event' ? 'calendar' : 'calendar-outline')} 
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
          
          {/* Target Info Card */}
          <Card style={[styles.targetCard, { backgroundColor: colors.surface }]}>
            <View style={styles.targetHeader}>
              <View style={[styles.iconContainer, { backgroundColor: colors.accentBlue + '20' }]}>
                <Ionicons 
                  name={targetType === 'course' ? 'school' : (targetType === 'event' ? 'calendar' : 'calendar-outline')} 
                  size={20} 
                  color={colors.accentBlue} 
                />
              </View>
              <View style={styles.targetInfo}>
                <Text style={[styles.targetType, { color: colors.primary }]}>
                  {targetType === 'course' ? 'Course' : targetType === 'event' ? 'Event' : 'Offering'}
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

          {/* Generate Section */}
          {!qrData && !error && (
            <Card style={[styles.generateCard, { backgroundColor: colors.surface }]}>
              <View style={styles.generateContent}>
                <View style={[styles.qrPlaceholder, { backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle }]}>
                  <Ionicons name="qr-code" size={64} color={colors.textMuted} />
                  <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
                    QR Code will appear here
                  </Text>
                </View>
                
                <Text style={[styles.description, { color: colors.textMuted }]}>
                  Generate a QR code that students can scan to mark their attendance for this {targetType}.
                </Text>
                
                <Button 
                  title={loading ? 'Generating...' : 'Generate QR Code'}
                  onPress={generateQR}
                  loading={loading}
                  disabled={loading}
                  style={styles.generateButton}
                />
              </View>
            </Card>
          )}

          {/* Error State */}
          {error && (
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
                  onPress={generateQR}
                  variant="outline"
                  style={styles.retryButton}
                />
              </View>
            </Card>
          )}

          {/* Success State with QR Code */}
          {qrData && (
            <Card style={[styles.successCard, { backgroundColor: colors.surface }]}>
              <View style={styles.successHeader}>
                <Ionicons name="checkmark-circle" size={24} color={colors.accentGreen} />
                <Text style={[styles.successTitle, { color: colors.accentGreen }]}>
                  QR Code Generated!
                </Text>
              </View>
              
              {/* QR Code Image */}
              <View style={[styles.qrContainer, { backgroundColor: colors.bg }]}>
                <Image 
                  source={{ uri: `data:image/png;base64,${qrData.qr_code}` }}
                  style={styles.qrImage}
                  resizeMode="contain"
                />
              </View>
              
              {/* QR Info */}
              <View style={styles.qrInfo}>
                <Text style={[styles.payloadLabel, { color: colors.textMuted }]}>
                  Payload:
                </Text>
                <Text style={[styles.payloadValue, { color: colors.charcoal }]}>
                  {qrData.payload}
                </Text>
              </View>
              
              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <Button 
                  title="Share QR Code"
                  onPress={shareQR}
                  variant="outline"
                  style={styles.actionButton}
                />
                <Button 
                  title="Save Image"
                  onPress={downloadQR}
                  style={styles.actionButton}
                />
              </View>
              
              {/* Instructions */}
              <View style={[styles.instructions, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={[styles.instructionsTitle, { color: colors.primary }]}>
                  How to use:
                </Text>
                <Text style={[styles.instructionsText, { color: colors.textMuted }]}>
                  1. Share or display this QR code to students{'\n'}
                  2. Students open My Hub and tap the QR scanner button{'\n'}
                  3. They point their camera at this QR code{'\n'}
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
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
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