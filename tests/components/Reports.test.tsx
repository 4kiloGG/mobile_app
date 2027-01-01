import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import AdminReportsScreen from '@/app/(main)/(admin)/reports';
import {
  createReportTemplate,
  downloadAndShareReport,
  generateReport,
  listReportArchives,
  listReportTemplates,
  runScheduledReports,
} from '@/services/reports';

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
  useAuth: () => ({
    token: 'tok-admin',
    user: { id: 'u-admin', token: 'tok-admin', role: 'admin', profileComplete: true, accountStatus: 'active' },
  }),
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
    spacing: { 2: 8, 3: 12, 4: 16, 5: 20 },
  }),
}));

jest.mock('@/components/primitives/Card', () => ({ children }: any) => children);
jest.mock('@/components/primitives/Typography', () => ({
  Typography: ({ children }: any) => {
    const { Text } = require('react-native');
    return <Text>{children}</Text>;
  },
}));
jest.mock('@/components/primitives/Button', () => ({ title, onPress }: any) => {
  const { TouchableOpacity, Text } = require('react-native');
  return (
    <TouchableOpacity onPress={onPress}>
      <Text>{title}</Text>
    </TouchableOpacity>
  );
});

jest.mock('@/services/reports', () => ({
  listReportTemplates: jest.fn(),
  listReportArchives: jest.fn(),
  createReportTemplate: jest.fn(),
  deleteReportTemplate: jest.fn(),
  generateReport: jest.fn(),
  runScheduledReports: jest.fn(),
  downloadAndShareReport: jest.fn(),
}));

const mockTemplate = {
  id: 'tpl-1',
  name: 'Weekly Attendance',
  data_source: 'attendance' as const,
  columns: [],
  filters: { ec_year: 2019 },
  default_format: 'pdf' as const,
  include_stamp_footer: true,
  schedule_frequency: 'weekly' as const,
  schedule_enabled: true,
};

const mockArchive = {
  id: 'arch-1',
  template_id: 'tpl-1',
  title: 'ጊቢ ጉባኤ Report',
  data_source: 'attendance' as const,
  format: 'xlsx' as const,
  columns: [],
  filters: {},
  include_stamp_footer: true,
  row_count: 5,
  filename: 'report.xlsx',
  content_type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  byte_size: 2048,
  sha256: '1234567890abcdef1234567890abcdef',
  trigger_source: 'scheduled' as const,
};

describe('AdminReportsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (listReportTemplates as jest.Mock).mockResolvedValue([mockTemplate]);
    (listReportArchives as jest.Mock).mockResolvedValue([mockArchive]);
    (generateReport as jest.Mock).mockResolvedValue(mockArchive);
    (createReportTemplate as jest.Mock).mockResolvedValue(mockTemplate);
    (runScheduledReports as jest.Mock).mockResolvedValue({ executed_count: 1, archives: [mockArchive] });
    (downloadAndShareReport as jest.Mock).mockResolvedValue('file:///cache/report.xlsx');
  });

  it('loads templates and archives and supports generating, saving, running, and downloading', async () => {
    const { getByText, getByPlaceholderText } = render(<AdminReportsScreen />);

    await waitFor(() => {
      expect(getByText('Weekly Attendance')).toBeTruthy();
      expect(getByText('ጊቢ ጉባኤ Report')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Report title (supports English & Amharic)'), 'Q1 Students');
    fireEvent.press(getByText('Students'));
    fireEvent.press(getByText('Excel'));
    fireEvent.press(getByText('Generate Report'));

    await waitFor(() => {
      expect(generateReport).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Q1 Students',
          data_source: 'students',
          format: 'xlsx',
          include_stamp_footer: false,
        }),
        'tok-admin'
      );
    });

    fireEvent.press(getByText('Save Template'));
    await waitFor(() => {
      expect(createReportTemplate).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Q1 Students',
          data_source: 'students',
          default_format: 'xlsx',
        }),
        'tok-admin'
      );
    });

    fireEvent.press(getByText('Run Now'));
    await waitFor(() => {
      expect(generateReport).toHaveBeenCalledWith({ template_id: 'tpl-1' }, 'tok-admin');
    });

    fireEvent.press(getByText('Run Due Schedules'));
    await waitFor(() => {
      expect(runScheduledReports).toHaveBeenCalledWith('tok-admin');
    });

    fireEvent.press(getByText('Download / Share'));
    await waitFor(() => {
      expect(downloadAndShareReport).toHaveBeenCalledWith(mockArchive, 'tok-admin');
    });
  });
});
