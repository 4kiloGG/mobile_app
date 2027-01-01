import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { apiDelete, apiGet, apiPost, apiRequest } from '@/services/api/client';
import {
  createReportTemplate,
  deleteReportTemplate,
  downloadAndShareReport,
  generateReport,
  getReportDownloadUrl,
  listReportArchives,
  listReportDataSources,
  listReportTemplates,
  runScheduledReports,
  updateReportTemplate,
} from '@/services/reports';

jest.mock('@/services/api/client', () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiDelete: jest.fn(),
  apiRequest: jest.fn(),
  attemptRefreshOnce: jest.fn(),
  sessionOf: () => 1,
  buildUrl: (path: string) => `http://localhost:8000${path.startsWith('/') ? '' : '/'}${path}`,
}));

jest.mock('expo-file-system', () => ({
  cacheDirectory: 'file:///cache/',
  downloadAsync: jest.fn(async (_url: string, target: string) => ({ uri: target })),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));

const sampleArchive = {
  id: 'arch-1',
  template_id: 'tpl-1',
  title: 'ጊቢ ጉባኤ Attendance',
  data_source: 'attendance' as const,
  format: 'pdf' as const,
  columns: ['member_id', 'full_name'],
  filters: { ec_year: 2019 },
  include_stamp_footer: true,
  footer_organization: 'ጊቢ ጉባኤ',
  footer_prepared_by: 'Dawit',
  footer_approved_by: 'Admin',
  row_count: 12,
  filename: 'attendance_20261224.pdf',
  content_type: 'application/pdf',
  byte_size: 4096,
  sha256: 'abcdef1234567890abcdef1234567890',
  trigger_source: 'manual' as const,
  generated_by: 'u-admin',
  generated_at: '2026-12-24T10:00:00Z',
};

const sampleTemplate = {
  id: 'tpl-1',
  name: 'Monthly Attendance',
  data_source: 'attendance' as const,
  columns: [],
  filters: {},
  default_format: 'pdf' as const,
  include_stamp_footer: true,
  schedule_frequency: 'monthly' as const,
  schedule_enabled: true,
};

describe('reports service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lists data sources, templates, and archives with bearer token', async () => {
    (apiGet as jest.Mock)
      .mockResolvedValueOnce([
        {
          key: 'attendance',
          label: 'Attendance',
          description: 'Desc',
          columns: [{ key: 'full_name', label: 'Full Name' }],
          filters: ['ec_year'],
        },
      ])
      .mockResolvedValueOnce([sampleTemplate])
      .mockResolvedValueOnce([sampleArchive]);

    const sources = await listReportDataSources('tok-admin');
    expect(sources).toHaveLength(1);
    expect(apiGet).toHaveBeenCalledWith('/admin/reports/data-sources', 'tok-admin');

    const templates = await listReportTemplates('tok-admin');
    expect(templates).toHaveLength(1);
    expect(apiGet).toHaveBeenCalledWith('/admin/reports/templates', 'tok-admin');

    const archives = await listReportArchives({ data_source: 'attendance', limit: 25 }, 'tok-admin');
    expect(archives).toHaveLength(1);
    expect(apiGet).toHaveBeenCalledWith('/admin/reports/archives?data_source=attendance&limit=25', 'tok-admin');
  });

  it('creates, updates, deletes templates and generates reports', async () => {
    (apiPost as jest.Mock)
      .mockResolvedValueOnce(sampleTemplate)
      .mockResolvedValueOnce(sampleArchive)
      .mockResolvedValueOnce({ executed_count: 1, archives: [sampleArchive] });
    (apiRequest as jest.Mock).mockResolvedValueOnce({ ...sampleTemplate, default_format: 'xlsx' });
    (apiDelete as jest.Mock).mockResolvedValueOnce(undefined);

    await createReportTemplate({ name: 'Monthly Attendance', data_source: 'attendance' }, 'tok-admin');
    expect(apiPost).toHaveBeenCalledWith(
      '/admin/reports/templates',
      { name: 'Monthly Attendance', data_source: 'attendance' },
      'tok-admin'
    );

    const updated = await updateReportTemplate('tpl-1', { default_format: 'xlsx' }, 'tok-admin');
    expect(updated.default_format).toBe('xlsx');

    await deleteReportTemplate('tpl-1', 'tok-admin');
    expect(apiDelete).toHaveBeenCalledWith('/admin/reports/templates/tpl-1', 'tok-admin');

    const gen = await generateReport({ template_id: 'tpl-1' }, 'tok-admin');
    expect(gen.id).toBe('arch-1');

    const sched = await runScheduledReports('tok-admin');
    expect(sched.executed_count).toBe(1);
  });

  it('downloads authenticated archive bytes and shares via expo-sharing', async () => {
    const url = getReportDownloadUrl('arch-1');
    expect(url).toContain('/admin/reports/archives/arch-1/download');

    const uri = await downloadAndShareReport(sampleArchive, 'tok-admin');
    expect(uri).toBe('file:///cache/attendance_20261224.pdf');
    expect(FileSystem.downloadAsync).toHaveBeenCalledWith(
      url,
      'file:///cache/attendance_20261224.pdf',
      { headers: { Authorization: 'Bearer tok-admin' } }
    );
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///cache/attendance_20261224.pdf', {
      mimeType: 'application/pdf',
      dialogTitle: 'ጊቢ ጉባኤ Attendance',
    });
  });
});
