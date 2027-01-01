import { z } from 'zod';

export const reportDataSourceNameSchema = z.enum([
  'attendance',
  'students',
  'courses',
  'families',
  'events',
]);
export type ReportDataSourceName = z.infer<typeof reportDataSourceNameSchema>;

export const reportFormatSchema = z.enum(['pdf', 'csv', 'xlsx']);
export type ReportFormat = z.infer<typeof reportFormatSchema>;

export const scheduleFrequencySchema = z.enum(['daily', 'weekly', 'monthly']);
export type ScheduleFrequency = z.infer<typeof scheduleFrequencySchema>;

export const triggerSourceSchema = z.enum(['manual', 'scheduled']);
export type TriggerSource = z.infer<typeof triggerSourceSchema>;

export const reportColumnMetaSchema = z.object({
  key: z.string(),
  label: z.string(),
});

export const reportDataSourceSchema = z.object({
  key: reportDataSourceNameSchema,
  label: z.string(),
  description: z.string(),
  columns: z.array(reportColumnMetaSchema),
  filters: z.array(z.string()),
});
export type ReportDataSourceMeta = z.infer<typeof reportDataSourceSchema>;

export const reportTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  data_source: reportDataSourceNameSchema,
  columns: z.array(z.string()).default([]),
  filters: z.record(z.string(), z.any()).default({}),
  default_format: reportFormatSchema.default('pdf'),
  include_stamp_footer: z.boolean().default(false),
  footer_organization: z.string().nullable().optional(),
  footer_prepared_by: z.string().nullable().optional(),
  footer_approved_by: z.string().nullable().optional(),
  schedule_frequency: scheduleFrequencySchema.nullable().optional(),
  schedule_enabled: z.boolean().default(false),
  next_run_at: z.string().nullable().optional(),
  last_run_at: z.string().nullable().optional(),
  created_by: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
});
export type ReportTemplateItem = z.infer<typeof reportTemplateSchema>;

export const reportArchiveSummarySchema = z.object({
  id: z.string(),
  template_id: z.string().nullable().optional(),
  title: z.string(),
  data_source: reportDataSourceNameSchema,
  format: reportFormatSchema,
  columns: z.array(z.string()).default([]),
  filters: z.record(z.string(), z.any()).default({}),
  include_stamp_footer: z.boolean().default(false),
  footer_organization: z.string().nullable().optional(),
  footer_prepared_by: z.string().nullable().optional(),
  footer_approved_by: z.string().nullable().optional(),
  row_count: z.number().default(0),
  filename: z.string(),
  content_type: z.string(),
  byte_size: z.number().default(0),
  sha256: z.string(),
  trigger_source: triggerSourceSchema.default('manual'),
  generated_by: z.string().nullable().optional(),
  generated_at: z.string().nullable().optional(),
});
export type ReportArchiveSummary = z.infer<typeof reportArchiveSummarySchema>;

export const scheduledRunResultSchema = z.object({
  executed_count: z.number(),
  archives: z.array(reportArchiveSummarySchema),
});
export type ScheduledRunResult = z.infer<typeof scheduledRunResultSchema>;
