import React from 'react';
import { render, waitFor } from '@testing-library/react-native';

import AdminBroadcastScreen from '@/app/(main)/(admin)/broadcast';
import AdminGraduationScreen from '@/app/(main)/(admin)/graduation';
import AdminReportsScreen from '@/app/(main)/(admin)/reports';
import { ThemeProvider } from '@/contexts/ThemeContext';
import {
  getBroadcastHistory,
  getBroadcastStats,
  getPushAdminStats,
} from '@/services/broadcast';
import { listAllStudents } from '@/services/families';
import { getGraduationSettings, listEligibleForGraduation } from '@/services/graduation';
import { listReportArchives, listReportTemplates } from '@/services/reports';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: any) => children,
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'admin-tok', isAdmin: true }),
}));

jest.mock('@/services/broadcast', () => ({
  getBroadcastHistory: jest.fn(),
  getBroadcastStats: jest.fn(),
  getPushAdminStats: jest.fn(),
  previewBroadcastTargets: jest.fn(),
  sendBroadcast: jest.fn(),
}));

jest.mock('@/services/graduation', () => ({
  getGraduationSettings: jest.fn(),
  listEligibleForGraduation: jest.fn(),
  reinstateStudent: jest.fn(),
  runGraduation: jest.fn(),
  updateGraduationSettings: jest.fn(),
}));

jest.mock('@/services/families', () => ({
  listAllStudents: jest.fn(),
}));

jest.mock('@/services/reports', () => ({
  listReportTemplates: jest.fn(),
  listReportArchives: jest.fn(),
  createReportTemplate: jest.fn(),
  deleteReportTemplate: jest.fn(),
  generateReport: jest.fn(),
  runScheduledReports: jest.fn(),
  downloadAndShareReport: jest.fn(),
}));

function wrap(node: React.ReactElement) {
  return render(<ThemeProvider>{node}</ThemeProvider>);
}

describe('Track I admin tools UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('AdminBroadcastScreen shows header, skeleton while loading, and EmptyState when empty', async () => {
    let resolveHistory: (v: any) => void;
    jest.mocked(getBroadcastHistory).mockImplementationOnce(
      () => new Promise(res => { resolveHistory = res; }),
    );
    jest.mocked(getBroadcastStats).mockResolvedValueOnce({ total_broadcasts: 0, total_recipients: 0 } as any);
    jest.mocked(getPushAdminStats).mockResolvedValueOnce({ active_devices: 2, total_devices: 3 } as any);

    const view = wrap(<AdminBroadcastScreen />);
    expect(view.getByText('Admin Broadcast')).toBeTruthy();
    expect(view.getByLabelText('Loading')).toBeTruthy();

    resolveHistory!([]);
    await waitFor(() => expect(view.getByText('No broadcasts yet')).toBeTruthy());
  });

  it('AdminGraduationScreen shows header, skeleton, accessible checkbox rows, and empty graduated state', async () => {
    let resolveSettings: (v: any) => void;
    jest.mocked(getGraduationSettings).mockImplementationOnce(
      () => new Promise(res => { resolveSettings = res; }),
    );
    jest.mocked(listEligibleForGraduation).mockResolvedValueOnce({
      ec_year: 2019,
      items: [
        {
          student_id: 's1',
          full_name: 'Dawit Bekele',
          member_id: 'GG-2014-0001',
          batch_year: 2014,
          year_of_study: 5,
        },
      ],
    } as any);
    jest.mocked(listAllStudents).mockResolvedValueOnce([] as any);

    const view = wrap(<AdminGraduationScreen />);
    expect(view.getByText('Graduation')).toBeTruthy();
    expect(view.getByLabelText('Loading')).toBeTruthy();

    resolveSettings!({ program_length_years: 5 });
    await waitFor(() => expect(view.getByText('Dawit Bekele')).toBeTruthy());
    expect(view.getByRole('checkbox', { name: 'Dawit Bekele' })).toBeTruthy();
    expect(view.getByText('No graduated students')).toBeTruthy();
  });

  it('AdminReportsScreen shows header, accessible radio pills, skeletons, and empty states', async () => {
    let resolveTpls: (v: any) => void;
    jest.mocked(listReportTemplates).mockImplementationOnce(
      () => new Promise(res => { resolveTpls = res; }),
    );
    jest.mocked(listReportArchives).mockResolvedValueOnce([] as any);

    const view = wrap(<AdminReportsScreen />);
    expect(view.getByText('Reports')).toBeTruthy();
    expect(view.getAllByRole('radio').length).toBeGreaterThanOrEqual(8);
    expect(view.getAllByLabelText('Loading')).toHaveLength(2);

    resolveTpls!([]);
    await waitFor(() => expect(view.getByText('No saved templates')).toBeTruthy());
    expect(view.getByText('No archived reports')).toBeTruthy();
  });
});
