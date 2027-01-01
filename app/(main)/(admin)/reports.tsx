import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type {
  ReportArchiveSummary,
  ReportDataSourceName,
  ReportFormat,
  ReportTemplateItem,
  ScheduleFrequency,
} from '@/schemas/reports';
import {
  createReportTemplate,
  deleteReportTemplate,
  downloadAndShareReport,
  generateReport,
  listReportArchives,
  listReportTemplates,
  runScheduledReports,
} from '@/services/reports';

const DATA_SOURCE_OPTIONS: { key: ReportDataSourceName; label: string }[] = [
  { key: 'attendance', label: 'Attendance' },
  { key: 'students', label: 'Students' },
  { key: 'courses', label: 'Courses' },
  { key: 'families', label: 'Families' },
  { key: 'events', label: 'Events' },
];

const FORMAT_OPTIONS: { key: ReportFormat; label: string }[] = [
  { key: 'pdf', label: 'PDF' },
  { key: 'csv', label: 'CSV' },
  { key: 'xlsx', label: 'Excel' },
];

const SCHEDULE_OPTIONS: { key: ScheduleFrequency | null; label: string }[] = [
  { key: null, label: 'On-Demand' },
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

function parseOptionalInt(text: string): number | undefined {
  const trimmed = text.trim();
  if (!trimmed) return undefined;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export default function AdminReportsScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();

  const [templates, setTemplates] = useState<ReportTemplateItem[]>([]);
  const [archives, setArchives] = useState<ReportArchiveSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Builder state
  const [title, setTitle] = useState('');
  const [dataSource, setDataSource] = useState<ReportDataSourceName>('attendance');
  const [format, setFormat] = useState<ReportFormat>('pdf');
  const [ecYearText, setEcYearText] = useState('');
  const [batchYearText, setBatchYearText] = useState('');
  const [includeGraduated, setIncludeGraduated] = useState<boolean | null>(null);
  const [includeFooter, setIncludeFooter] = useState(false);
  const [footerOrg, setFooterOrg] = useState('Gibi Gubae Student Fellowship — ጊቢ ጉባኤ');
  const [footerPreparedBy, setFooterPreparedBy] = useState('');
  const [footerApprovedBy, setFooterApprovedBy] = useState('');
  const [scheduleFrequency, setScheduleFrequency] = useState<ScheduleFrequency | null>(null);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [tpls, archs] = await Promise.all([
        listReportTemplates(token),
        listReportArchives({ limit: 50 }, token),
      ]);
      setTemplates(tpls);
      setArchives(archs);
      setLoaded(true);
    } catch (e: any) {
      setError(e?.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const buildFilters = (): Record<string, any> => {
    const filters: Record<string, any> = {};
    const ecYear = parseOptionalInt(ecYearText);
    const batchYear = parseOptionalInt(batchYearText);
    if (ecYear != null) filters.ec_year = ecYear;
    if (batchYear != null) filters.batch_year = batchYear;
    if (dataSource === 'attendance' && includeGraduated !== null) {
      filters.include_graduated = includeGraduated;
    }
    return filters;
  };

  const handleGenerate = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const created = await generateReport(
        {
          title: title.trim() || undefined,
          data_source: dataSource,
          format,
          filters: buildFilters(),
          include_stamp_footer: includeFooter,
          footer_organization: includeFooter ? footerOrg.trim() || null : null,
          footer_prepared_by: includeFooter ? footerPreparedBy.trim() || null : null,
          footer_approved_by: includeFooter ? footerApprovedBy.trim() || null : null,
        },
        token,
      );
      Alert.alert('Report Archived', `${created.title} (${created.format.toUpperCase()}, ${created.row_count} rows)`);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to generate report');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTemplate = async () => {
    if (!token) return;
    const name = title.trim();
    if (!name) {
      Alert.alert('Name required', 'Enter a report title to save as a template.');
      return;
    }
    setBusy(true);
    try {
      await createReportTemplate(
        {
          name,
          data_source: dataSource,
          filters: buildFilters(),
          default_format: format,
          include_stamp_footer: includeFooter,
          footer_organization: includeFooter ? footerOrg.trim() || null : null,
          footer_prepared_by: includeFooter ? footerPreparedBy.trim() || null : null,
          footer_approved_by: includeFooter ? footerApprovedBy.trim() || null : null,
          schedule_frequency: scheduleFrequency,
          schedule_enabled: scheduleFrequency !== null,
        },
        token,
      );
      setTitle('');
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to save template');
    } finally {
      setBusy(false);
    }
  };

  const handleRunTemplate = async (tpl: ReportTemplateItem) => {
    if (!token) return;
    setBusy(true);
    try {
      await generateReport({ template_id: tpl.id }, token);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to run template');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTemplate = async (tpl: ReportTemplateItem) => {
    if (!token) return;
    setBusy(true);
    try {
      await deleteReportTemplate(tpl.id, token);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to delete template');
    } finally {
      setBusy(false);
    }
  };

  const handleRunScheduled = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await runScheduledReports(token);
      Alert.alert('Scheduled Reports', `Executed ${res.executed_count} due report(s).`);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to run scheduled reports');
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async (archive: ReportArchiveSummary) => {
    if (!token) return;
    setBusy(true);
    try {
      await downloadAndShareReport(archive, token);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to download report');
    } finally {
      setBusy(false);
    }
  };

  const inputStyle = {
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    backgroundColor: colors.surfaceAlt,
    color: colors.charcoal,
  };

  const renderPill = (label: string, selected: boolean, onPress: () => void, key: string) => (
    <Pressable
      key={key}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        minHeight: 36,
        justifyContent: 'center',
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.borderSubtle,
        backgroundColor: selected ? colors.primary : colors.surfaceAlt,
      }}
    >
      <Typography
        variant="bodySm"
        style={{ color: selected ? colors.primaryContrast : colors.charcoal, fontWeight: '600' }}
      >
        {label}
      </Typography>
    </Pressable>
  );

  const hasScheduled = templates.some(t => t.schedule_enabled);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Reports"
        subtitle="Build, schedule & export fellowship reports"
        icon="document-text-outline"
        onBack={() => router.back()}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: horizontalPad, paddingBottom: 72 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && loaded}
            onRefresh={() => void load()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Builder */}
        <Card padded style={{ gap: 10 }}>
          <Typography variant="headingSm">Build Report</Typography>
          <TextInput
            accessibilityLabel="Report title"
            placeholder="Report title (supports English & Amharic)"
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
            style={inputStyle}
          />

          <Typography variant="bodySmMuted">Data Source</Typography>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {DATA_SOURCE_OPTIONS.map(opt =>
              renderPill(opt.label, dataSource === opt.key, () => setDataSource(opt.key), opt.key),
            )}
          </View>

          <Typography variant="bodySmMuted">Format</Typography>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {FORMAT_OPTIONS.map(opt =>
              renderPill(opt.label, format === opt.key, () => setFormat(opt.key), opt.key),
            )}
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              accessibilityLabel="E.C. Year"
              placeholder="E.C. Year (optional)"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              value={ecYearText}
              onChangeText={setEcYearText}
              style={[inputStyle, { flex: 1 }]}
            />
            <TextInput
              accessibilityLabel="Batch Year"
              placeholder="Batch Year (optional)"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              value={batchYearText}
              onChangeText={setBatchYearText}
              style={[inputStyle, { flex: 1 }]}
            />
          </View>

          {dataSource === 'attendance' ? (
            <View style={{ gap: 6 }}>
              <Typography variant="bodySmMuted">Graduated students</Typography>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {([
                  { value: null, label: 'Automatic' },
                  { value: true, label: 'Include' },
                  { value: false, label: 'Exclude' },
                ] as const).map(option =>
                  renderPill(
                    option.label,
                    includeGraduated === option.value,
                    () => setIncludeGraduated(option.value),
                    `graduated-${String(option.value)}`,
                  ),
                )}
              </View>
              <Typography variant="bodyXs">
                Automatic includes graduates for a past E.C. year and excludes them for the current year or all years.
              </Typography>
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="bodySm">Include Stamp & Signature Footer</Typography>
            <Switch
              accessibilityLabel="Include stamp and signature footer"
              value={includeFooter}
              onValueChange={setIncludeFooter}
            />
          </View>

          {includeFooter ? (
            <View style={{ gap: 8 }}>
              <TextInput
                placeholder="Organization"
                placeholderTextColor={colors.textMuted}
                value={footerOrg}
                onChangeText={setFooterOrg}
                style={inputStyle}
              />
              <TextInput
                placeholder="Prepared By"
                placeholderTextColor={colors.textMuted}
                value={footerPreparedBy}
                onChangeText={setFooterPreparedBy}
                style={inputStyle}
              />
              <TextInput
                placeholder="Approved By"
                placeholderTextColor={colors.textMuted}
                value={footerApprovedBy}
                onChangeText={setFooterApprovedBy}
                style={inputStyle}
              />
            </View>
          ) : null}

          <Typography variant="bodySmMuted">Template Schedule</Typography>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SCHEDULE_OPTIONS.map(opt =>
              renderPill(
                opt.label,
                scheduleFrequency === opt.key,
                () => setScheduleFrequency(opt.key),
                opt.key ?? 'on-demand',
              ),
            )}
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button title="Generate Report" disabled={busy} onPress={() => void handleGenerate()} />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="Save Template"
                variant="outline"
                disabled={busy}
                onPress={() => void handleSaveTemplate()}
              />
            </View>
          </View>
        </Card>

        {error && !loaded ? (
          <LoadError message={error} onRetry={() => void load()} />
        ) : null}

        {/* Saved Templates */}
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <Typography variant="headingSm">Saved Templates</Typography>
            {hasScheduled ? (
              <Button
                title="Run Due Schedules"
                variant="outline"
                disabled={busy}
                onPress={() => void handleRunScheduled()}
              />
            ) : null}
          </View>
          {loading && !loaded ? (
            <ListSkeleton count={2} />
          ) : templates.length === 0 ? (
            <EmptyState
              icon="bookmarks-outline"
              title="No saved templates"
              description="No saved report templates yet."
            />
          ) : (
            templates.map(tpl => (
              <Card key={tpl.id} padded style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Typography variant="headingSm" style={{ flex: 1 }}>
                    {tpl.name}
                  </Typography>
                  <StatusBadge label={tpl.default_format.toUpperCase()} tone="info" />
                </View>
                <Typography variant="bodySmMuted">
                  {`${tpl.data_source} · ${tpl.default_format.toUpperCase()} · ${
                    tpl.schedule_enabled && tpl.schedule_frequency
                      ? `Scheduled (${tpl.schedule_frequency})`
                      : 'On-Demand'
                  }`}
                </Typography>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Button
                      title="Run Now"
                      disabled={busy}
                      onPress={() => void handleRunTemplate(tpl)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      title="Delete"
                      variant="outline"
                      disabled={busy}
                      onPress={() => void handleDeleteTemplate(tpl)}
                    />
                  </View>
                </View>
              </Card>
            ))
          )}
        </View>

        {/* Immutable Archived Reports */}
        <View style={{ gap: 10 }}>
          <Typography variant="headingSm">Archived Reports</Typography>
          {loading && !loaded ? (
            <ListSkeleton count={2} />
          ) : archives.length === 0 ? (
            <EmptyState
              icon="archive-outline"
              title="No archived reports"
              description="No archived reports yet."
            />
          ) : (
            archives.map(arch => (
              <Card key={arch.id} padded style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Typography variant="headingSm" style={{ flex: 1 }}>
                    {arch.title}
                  </Typography>
                  <StatusBadge label={arch.format.toUpperCase()} tone="info" />
                </View>
                <Typography variant="bodySmMuted">
                  {`${arch.data_source} · ${arch.format.toUpperCase()} · ${arch.row_count} rows · ${arch.trigger_source}`}
                </Typography>
                <Typography variant="bodySmMuted">
                  {`SHA-256: ${arch.sha256.slice(0, 12)}…`}
                </Typography>
                <Button
                  title="Download / Share"
                  variant="outline"
                  disabled={busy}
                  onPress={() => void handleDownload(arch)}
                />
              </Card>
            ))
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
