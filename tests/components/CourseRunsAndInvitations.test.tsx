import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import CourseInvitationsScreen from '@/app/(main)/hub/course-invitations';
import AdminSemestersScreen from '@/app/(main)/(admin)/semesters';
import AdminCourseRunsScreen from '@/app/(main)/(admin)/courses/(course)/runs';
import {
  dispatchCourseRun,
  listCourseRuns,
  listRunRegistrationRequests,
  listMyRegistrationRequests,
  respondToRegistrationRequest,
  updateCourseRun,
} from '@/services/course-runs';
import { listSemesters, upsertSemester } from '@/services/semesters';
import { queryWrapper } from '../helpers/query';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: any) => children,
}));
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'tok' }),
}));
jest.mock('@/contexts/AdminCourseContext', () => ({
  useAdminCourse: () => ({ courseId: 'c-1' }),
}));
jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({
    colors: {
      bg: '#fff',
      surface: '#fff',
      surfaceAlt: '#f5f5f5',
      borderSubtle: '#ddd',
      charcoal: '#111',
      textMuted: '#666',
      primary: '#0a5d47',
      primaryContrast: '#fff',
    },
    spacing: { 4: 16 },
  }),
}));
jest.mock('@/components/forms/DateTimeField', () => ({ DateTimeField: () => null }));
jest.mock('@/components/primitives/TextField', () => ({
  TextField: ({ label, value, onChangeText }: any) => {
    const { TextInput } = require('react-native');
    return <TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} />;
  },
}));
jest.mock('@/components/primitives/Card', () => ({ children }: any) => children);
jest.mock('@/components/primitives/Typography', () => ({
  Typography: ({ children }: any) => {
    const { Text } = require('react-native');
    return <Text>{children}</Text>;
  },
}));
jest.mock('@/components/primitives/Button', () => ({ title, onPress, disabled }: any) => {
  const { TouchableOpacity, Text } = require('react-native');
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled}>
      <Text>{title}</Text>
    </TouchableOpacity>
  );
});

jest.mock('@/services/course-runs', () => ({
  listMyRegistrationRequests: jest.fn(),
  respondToRegistrationRequest: jest.fn(),
  listCourseRuns: jest.fn(),
  listRunRegistrationRequests: jest.fn(),
  createCourseRun: jest.fn(),
  updateCourseRun: jest.fn(),
  dispatchCourseRun: jest.fn(),
}));
jest.mock('@/services/semesters', () => ({
  listSemesters: jest.fn(),
  upsertSemester: jest.fn(),
  autoCompleteExpiredRuns: jest.fn(),
}));

describe('Q29 & Q32 screens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (listRunRegistrationRequests as jest.Mock).mockResolvedValue({ items: [], telegram_counts: { queued: 0, sent: 0, failed: 0, skipped: 0 } });
  });

  it('CourseInvitationsScreen accepts a pending invitation', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (listMyRegistrationRequests as jest.Mock).mockResolvedValue([
      {
        id: 'inv-1',
        run_id: 'r-1',
        course_id: 'c-1',
        course_title: 'Foundations',
        ec_year: 2019,
        batch_year: 2016,
        student_id: 's-1',
        status: 'pending',
        note: 'Please join',
      },
    ]);
    (respondToRegistrationRequest as jest.Mock).mockResolvedValueOnce({
      request: { id: 'inv-1', run_id: 'r-1', course_id: 'c-1', student_id: 's-1', status: 'accepted' },
      enrolled: true,
    });

    const { findByText, getByText } = render(<CourseInvitationsScreen />, queryWrapper());
    expect(await findByText('Foundations')).toBeTruthy();
    fireEvent.press(getByText('Accept'));

    await waitFor(() => {
      expect(respondToRegistrationRequest).toHaveBeenCalledWith('tok', 'inv-1', 'accept');
    });
    alertSpy.mockRestore();
  });

  it('AdminSemestersScreen loads and saves Semester 1 dates', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (listSemesters as jest.Mock).mockResolvedValue([
      { id: 'sem-1', ec_year: 2019, semester_number: 1, starts_on: '2026-09-15', ends_on: '2027-01-31' },
    ]);
    (upsertSemester as jest.Mock).mockResolvedValueOnce({
      id: 'sem-1', ec_year: 2019, semester_number: 1, starts_on: '2026-09-15', ends_on: '2027-01-31',
    });

    const { findByText, getByText } = render(<AdminSemestersScreen />);
    expect(await findByText('Semester 1')).toBeTruthy();
    fireEvent.press(getByText('Save Semester 1'));

    await waitFor(() => {
      expect(upsertSemester).toHaveBeenCalledWith(
        'tok',
        expect.any(Number),
        1,
        { starts_on: '2026-09-15', ends_on: '2027-01-31', name: 'Semester 1' }
      );
    });
    alertSpy.mockRestore();
  });

  it('AdminCourseRunsScreen lists runs and dispatches request_batch', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (listCourseRuns as jest.Mock).mockResolvedValue([
      {
        id: 'r-1',
        course_id: 'c-1',
        ec_year: 2019,
        batch_year: 2016,
        starts_on: '2026-09-15',
        ends_on: '2027-01-31',
        status: 'open',
      },
    ]);
    (listSemesters as jest.Mock).mockResolvedValue([]);
    (listRunRegistrationRequests as jest.Mock).mockResolvedValue({ items: [], telegram_counts: { queued: 0, sent: 0, failed: 0, skipped: 0 } });
    (dispatchCourseRun as jest.Mock).mockResolvedValueOnce({
      run_id: 'r-1',
      mode: 'request_batch',
      invited_count: 10,
    });

    const { findByText, getByText } = render(<AdminCourseRunsScreen />, queryWrapper());
    expect(await findByText('2019 E.C. · Batch 2016')).toBeTruthy();
    fireEvent.press(getByText('Invite the whole batch'));

    await waitFor(() => {
      expect(dispatchCourseRun).toHaveBeenCalledWith('tok', 'r-1', {
        mode: 'request_batch',
        student_ids: undefined,
        note: undefined,
      });
    });
    alertSpy.mockRestore();
  });

  const openRun = { id: 'r-1', course_id: 'c-1', ec_year: 2019, batch_year: 2016, status: 'open' };
  const show = (run: object) => {
    (listCourseRuns as jest.Mock).mockResolvedValue([run]);
    (listSemesters as jest.Mock).mockResolvedValue([]);
    return render(<AdminCourseRunsScreen />, queryWrapper());
  };

  it('closes registration, and a closed run only offers to reopen it', async () => {
    const view = show(openRun);
    const close = await view.findByText('Close registration');
    (listCourseRuns as jest.Mock).mockResolvedValue([{ ...openRun, status: 'closed' }]);
    fireEvent.press(close);

    fireEvent.press(await view.findByText('Reopen registration'));
    await waitFor(() => expect(updateCourseRun).toHaveBeenLastCalledWith('tok', 'r-1', { status: 'open' }));
    expect(updateCourseRun).toHaveBeenCalledWith('tok', 'r-1', { status: 'closed' });
    expect(view.queryByText('Invite the whole batch')).toBeNull();
    expect(view.queryByText('Show registration QR')).toBeNull();
  });

  it.each([
    ['Complete run', () => expect(updateCourseRun).toHaveBeenCalledWith('tok', 'r-1', { status: 'completed' })],
    ['Register the whole batch now', () =>
      expect(dispatchCourseRun).toHaveBeenCalledWith('tok', 'r-1', expect.objectContaining({ mode: 'auto_register_batch' }))],
  ])('%s asks first', async (title, sent) => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (dispatchCourseRun as jest.Mock).mockResolvedValue({ run_id: 'r-1', mode: 'auto_register_batch', enrolled_count: 3 });
    const view = show(openRun);
    fireEvent.press(await view.findByText(title));

    expect(updateCourseRun).not.toHaveBeenCalled();
    expect(dispatchCourseRun).not.toHaveBeenCalled();
    const buttons = alertSpy.mock.calls[0][2]!;
    buttons[1].onPress!();
    await waitFor(sent);
    alertSpy.mockRestore();
  });

  it('invites students by member ID and stops anything else', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (dispatchCourseRun as jest.Mock).mockResolvedValue({ run_id: 'r-1', mode: 'request_students', invited_count: 1, skipped_count: 1 });
    const view = show(openRun);
    const field = await view.findByLabelText('Member IDs (GG-2018-0013, ...)');

    fireEvent.changeText(field, 'GG-2016-0001, abel');
    fireEvent.press(view.getByText('Invite these students'));
    expect(alertSpy).toHaveBeenLastCalledWith('Check the member IDs', expect.stringContaining('abel'));
    expect(dispatchCourseRun).not.toHaveBeenCalled();

    fireEvent.changeText(field, 'GG-2016-0001 GG-2017-0002');
    fireEvent.press(view.getByText('Invite these students'));
    await waitFor(() => expect(alertSpy).toHaveBeenLastCalledWith('Done', expect.stringContaining('Skipped 1')));
    expect(dispatchCourseRun).toHaveBeenCalledWith('tok', 'r-1', expect.objectContaining({ student_ids: ['GG-2016-0001', 'GG-2017-0002'] }));
    alertSpy.mockRestore();
  });
});
