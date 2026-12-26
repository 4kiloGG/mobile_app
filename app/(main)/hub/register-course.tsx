import React, { useState } from 'react';
import { ActivityIndicator, Alert, Modal, RefreshControl, ScrollView } from 'react-native';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { Typography } from '@/components/primitives/Typography';
import QRScanner from '@/components/QRScanner';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useCourseRegistration, useOpenCourseRuns } from '@/hooks/useCourseRegistration';
import type { OpenCourseRun } from '@/schemas/course-runs';
import { errorMessage } from '@/utils/error-message';
import { registrationErrorMessage } from '@/utils/registration';

export default function RegisterCourseScreen() {
  const { colors, spacing } = useThemeTokens();
  const { data: runs, error, isLoading, isRefetching, refetch } = useOpenCourseRuns();
  const { register, registering } = useCourseRegistration();
  const [scanning, setScanning] = useState(false);

  const handleRegister = async (target: { run_id: string } | { qr_code: string }) => {
    if (registering) return;
    try {
      const { already_registered } = await register(target);
      Alert.alert(
        already_registered ? 'Already registered' : 'Registered',
        already_registered ? 'You are already in this course.' : 'You can find the course in My Courses.'
      );
    } catch (e) {
      Alert.alert('Not registered', registrationErrorMessage(e));
    } finally {
      setScanning(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}
      contentContainerStyle={{ padding: 20, gap: spacing[4], paddingBottom: 72 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      <Typography variant="headingLg">Register for a Course</Typography>
      <Button title="Scan registration QR" variant="outline" disabled={registering} onPress={() => setScanning(true)} />

      {isLoading ? <ActivityIndicator /> : null}
      {error && !runs ? (
        <LoadError message={errorMessage(error, 'Failed to load open courses.')} onRetry={() => void refetch()} />
      ) : null}
      {runs?.length === 0 ? (
        <Card padded>
          <Typography variant="bodySmMuted">No courses are open for registration right now.</Typography>
        </Card>
      ) : null}
      {runs?.map(run => (
        <RunCard key={run.id} run={run} busy={registering} onRegister={() => void handleRegister({ run_id: run.id })} />
      ))}

      <Modal visible={scanning} animationType="slide" onRequestClose={() => setScanning(false)}>
        <QRScanner
          isScanning={!registering}
          onScan={text => void handleRegister({ qr_code: text })}
          onClose={() => setScanning(false)}
        />
      </Modal>
    </ScrollView>
  );
}

function RunCard({ run, busy, onRegister }: { run: OpenCourseRun; busy: boolean; onRegister: () => void }) {
  return (
    <Card padded style={{ gap: 8 }}>
      <Typography variant="headingSm">{run.course_title ?? 'Course'}</Typography>
      <Typography variant="bodySmMuted">
        {[run.course_code, `${run.ec_year} E.C.`, run.batch_year != null ? `Batch ${run.batch_year}` : 'All batches']
          .filter(Boolean)
          .join(' · ')}
      </Typography>
      {run.registered ? (
        <Typography variant="bodySm">Registered</Typography>
      ) : run.can_register ? (
        <Button title="Register" disabled={busy} onPress={onRegister} />
      ) : (
        <Typography variant="bodySmMuted">Not open to your batch</Typography>
      )}
    </Card>
  );
}
