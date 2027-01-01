import { Share } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { z } from 'zod';
import { apiDelete, apiGet, apiPost, apiRequest, attemptRefreshOnce, buildUrl, sessionOf } from './api/client';
import {
  type ReportArchiveSummary,
  type ReportDataSourceMeta,
  type ReportDataSourceName,
  type ReportFormat,
  type ReportTemplateItem,
  type ScheduleFrequency,
  type ScheduledRunResult,
  reportArchiveSummarySchema,
  reportDataSourceSchema,
  reportTemplateSchema,
  scheduledRunResultSchema,
} from '@/schemas/reports';

export interface CreateReportTemplatePayload {
  name: string;
  description?: string | null;
  data_source: ReportDataSourceName;
  columns?: string[];
  filters?: Record<string, any>;
  default_format?: ReportFormat;
  include_stamp_footer?: boolean;
  footer_organization?: string | null;
  footer_prepared_by?: string | null;
  footer_approved_by?: string | null;
  schedule_frequency?: ScheduleFrequency | null;
  schedule_enabled?: boolean;
}

export interface GenerateReportPayload {
  template_id?: string | null;
  title?: string | null;
  data_source?: ReportDataSourceName | null;
  format?: ReportFormat | null;
  columns?: string[] | null;
  filters?: Record<string, any> | null;
  include_stamp_footer?: boolean | null;
  footer_organization?: string | null;
  footer_prepared_by?: string | null;
  footer_approved_by?: string | null;
}

export async function listReportDataSources(token: string): Promise<ReportDataSourceMeta[]> {
  const raw = await apiGet('/admin/reports/data-sources', token);
  const parsed = z.array(reportDataSourceSchema).safeParse(raw);
  if (!parsed.success) throw new Error('Malformed report data sources response');
  return parsed.data;
}

export async function listReportTemplates(token: string): Promise<ReportTemplateItem[]> {
  const raw = await apiGet('/admin/reports/templates', token);
  const parsed = z.array(reportTemplateSchema).safeParse(raw);
  if (!parsed.success) throw new Error('Malformed report templates response');
  return parsed.data;
}

export async function createReportTemplate(
  payload: CreateReportTemplatePayload,
  token: string
): Promise<ReportTemplateItem> {
  const raw = await apiPost('/admin/reports/templates', payload, token);
  const parsed = reportTemplateSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed created report template response');
  return parsed.data;
}

export async function updateReportTemplate(
  id: string,
  patch: Partial<CreateReportTemplatePayload>,
  token: string
): Promise<ReportTemplateItem> {
  const raw = await apiRequest(`/admin/reports/templates/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
    token,
  });
  const parsed = reportTemplateSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed updated report template response');
  return parsed.data;
}

export async function deleteReportTemplate(id: string, token: string): Promise<void> {
  await apiDelete(`/admin/reports/templates/${encodeURIComponent(id)}`, token);
}

export async function generateReport(
  payload: GenerateReportPayload,
  token: string
): Promise<ReportArchiveSummary> {
  const raw = await apiPost('/admin/reports/generate', payload, token);
  const parsed = reportArchiveSummarySchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed generated report response');
  return parsed.data;
}

export async function runScheduledReports(token: string): Promise<ScheduledRunResult> {
  const raw = await apiPost('/admin/reports/run-scheduled', {}, token);
  const parsed = scheduledRunResultSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed scheduled reports response');
  return parsed.data;
}

export async function listReportArchives(
  params: { data_source?: ReportDataSourceName; template_id?: string; limit?: number } = {},
  token: string
): Promise<ReportArchiveSummary[]> {
  const q: string[] = [];
  if (params.data_source) q.push(`data_source=${encodeURIComponent(params.data_source)}`);
  if (params.template_id) q.push(`template_id=${encodeURIComponent(params.template_id)}`);
  if (params.limit != null) q.push(`limit=${encodeURIComponent(String(params.limit))}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  const raw = await apiGet(`/admin/reports/archives${qs}`, token);
  const parsed = z.array(reportArchiveSummarySchema).safeParse(raw);
  if (!parsed.success) throw new Error('Malformed report archives response');
  return parsed.data;
}

export function getReportDownloadUrl(archiveId: string): string {
  return buildUrl(`/admin/reports/archives/${encodeURIComponent(archiveId)}/download`);
}

export async function downloadAndShareReport(
  archive: ReportArchiveSummary,
  token: string
): Promise<string> {
  const url = getReportDownloadUrl(archive.id);
  const cacheDir = FileSystem.cacheDirectory || '';
  const targetUri = `${cacheDir}${archive.filename}`;
  let result = await FileSystem.downloadAsync(url, targetUri, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (result.status === 401) {
    const refreshed = await attemptRefreshOnce(sessionOf(token));
    if (refreshed.kind === 'unavailable') throw refreshed.error;
    if (refreshed.kind === 'ok') {
      result = await FileSystem.downloadAsync(url, targetUri, {
        headers: { Authorization: `Bearer ${refreshed.accessToken}` },
      });
    }
  }
  if (typeof result.status === 'number' && result.status >= 400) {
    throw new Error(`Failed to download report (HTTP ${result.status})`);
  }
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(result.uri, {
      mimeType: archive.content_type,
      dialogTitle: archive.title,
    });
  } else {
    await Share.share({
      title: archive.title,
      message: `${archive.title} (${archive.filename})`,
      url: result.uri,
    });
  }
  return result.uri;
}
