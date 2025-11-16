import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/primitives/Button';
import Select from '@/components/primitives/Select';
import { listEnrollments, enrollStudents, removeEnrollment, listEnrollmentCandidates } from '@/services/courses';
import type { EnrollmentFilterParams, EnrollmentCandidateFilterParams } from '@/services/courses';
import type { EnrollmentListItem, EnrollmentCandidate } from '@/schemas/courses';
import { academicYearEnum, departmentEnum, genderEnum } from '@/schemas/profile';
import { useToast } from '@/components/primitives/Toast';

const humanize = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
const toOptions = (values: readonly string[]) => values.map((value) => ({ label: humanize(value), value }));
const departmentOptions = toOptions(departmentEnum.options);
const academicYearOptions = toOptions(academicYearEnum.options);
const genderOptions = toOptions(genderEnum.options);

const formatMetaLine = (item: { department?: string | null; academic_year?: string | null; gender?: string | null }) => {
  const parts = [item.department, item.academic_year, item.gender && humanize(item.gender.toLowerCase())]
    .filter(Boolean)
    .map((part) => (part as string).trim());
  return parts.length ? parts.join(' • ') : '-';
};

const formatDate = (value?: Date | string | null) => {
  if (!value) return null;
  const dateObj = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dateObj.getTime())) return null;
  return dateObj.toISOString().split('T')[0];
};

export default function AdminCourseEnrollments() {
  const { colors } = useThemeTokens();
  const { token } = useAuth();
  const { courseId } = useAdminCourse();
  const { show } = useToast();
  const [items, setItems] = useState<EnrollmentListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [ids, setIds] = useState('');
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState<string | undefined>();
  const [batch, setBatch] = useState<string | undefined>();
  const [gender, setGender] = useState<string | undefined>();
  const [activeAccordion, setActiveAccordion] = useState<'enrolled' | 'candidates' | null>('enrolled');
  const [candidateSearch, setCandidateSearch] = useState('');
  const [candidateDepartment, setCandidateDepartment] = useState<string | undefined>();
  const [candidateBatch, setCandidateBatch] = useState<string | undefined>();
  const [candidateGender, setCandidateGender] = useState<string | undefined>();
  const [candidateLimit, setCandidateLimit] = useState('25');
  const [candidateItems, setCandidateItems] = useState<EnrollmentCandidate[]>([]);
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [candidateSelection, setCandidateSelection] = useState<Set<string>>(new Set());
  const [addingCandidates, setAddingCandidates] = useState(false);
  const toggleAccordion = useCallback((panel: 'enrolled' | 'candidates') => {
    setActiveAccordion((prev) => (prev === panel ? null : panel));
  }, []);

  const buildFilters = useCallback(
    (overrides: EnrollmentFilterParams = {}) => {
      const merged: EnrollmentFilterParams = {
        search,
        department,
        batch,
        gender,
        ...overrides,
      };
      return {
        search: merged.search?.trim() || undefined,
        department: merged.department,
        batch: merged.batch,
        gender: merged.gender,
      };
    },
    [search, department, batch, gender],
  );

  const buildCandidateFilters = useCallback(
    (overrides: Partial<EnrollmentCandidateFilterParams> = {}) => {
      const fallbackLimit = Number.parseInt(candidateLimit, 10);
      const baseLimit = Number.isFinite(fallbackLimit) && fallbackLimit > 0 ? fallbackLimit : 50;
      const merged: EnrollmentCandidateFilterParams = {
        search: candidateSearch,
        department: candidateDepartment,
        batch: candidateBatch,
        gender: candidateGender,
        limit: baseLimit,
        ...overrides,
      };
      const normalizedLimit =
        typeof merged.limit === 'number' && merged.limit > 0 ? Math.min(merged.limit, 200) : 50;
      return {
        search: merged.search?.trim() || undefined,
        department: merged.department,
        batch: merged.batch,
        gender: merged.gender,
        limit: normalizedLimit,
      };
    },
    [candidateSearch, candidateDepartment, candidateBatch, candidateGender, candidateLimit],
  );

  const refresh = useCallback(async (overrides?: EnrollmentFilterParams) => {
    if (!token || !courseId) return;
    setLoading(true);
    try {
      const res = await listEnrollments(token, courseId, buildFilters(overrides ?? {}));
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  }, [token, courseId, buildFilters]);

  const refreshCandidates = useCallback(
    async (overrides?: Partial<EnrollmentCandidateFilterParams>) => {
      if (!token || !courseId) return;
      setCandidateLoading(true);
      try {
        const res = await listEnrollmentCandidates(token, courseId, buildCandidateFilters(overrides ?? {}));
        const nextItems = res.items || [];
        setCandidateItems(nextItems);
        setCandidateSelection((prev) => {
          if (!prev.size) return prev;
          const valid = new Set<string>();
          nextItems.forEach((item) => {
            if (item.student_id && prev.has(item.student_id)) {
              valid.add(item.student_id);
            }
          });
          return valid;
        });
      } catch (error) {
        show('Failed to load unenrolled students', 'error');
      } finally {
        setCandidateLoading(false);
      }
    },
    [token, courseId, buildCandidateFilters, show],
  );

  const toggleCandidateSelection = useCallback((studentId: string) => {
    if (!studentId) return;
    setCandidateSelection((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
  }, []);

  const handleAddSelectedCandidates = useCallback(async () => {
    if (!token || !courseId || candidateSelection.size === 0) return;
    setAddingCandidates(true);
    const idsToAdd = Array.from(candidateSelection);
    try {
      await enrollStudents(token, courseId, idsToAdd);
      show(`Added ${idsToAdd.length} student${idsToAdd.length > 1 ? 's' : ''}`, 'success');
      setCandidateSelection(new Set());
      await Promise.all([refresh(), refreshCandidates()]);
    } catch (error) {
      show('Failed to add selected students', 'error');
    } finally {
      setAddingCandidates(false);
    }
  }, [token, courseId, candidateSelection, refresh, refreshCandidates, show]);

  const handleResetCandidateFilters = useCallback(() => {
    setCandidateSearch('');
    setCandidateDepartment(undefined);
    setCandidateBatch(undefined);
    setCandidateGender(undefined);
    setCandidateLimit('25');
    setCandidateItems([]);
    setCandidateSelection(new Set());
    void refreshCandidates({ search: undefined, department: undefined, batch: undefined, gender: undefined, limit: 25 });
  }, [refreshCandidates]);

  const handleApplyFilters = () => {
    void refresh();
  };

  const handleResetFilters = () => {
    setSearch('');
    setDepartment(undefined);
    setBatch(undefined);
    setGender(undefined);
    void refresh({ search: undefined, department: undefined, batch: undefined, gender: undefined });
  };

  useEffect(() => { refresh(); }, [refresh]);
  const enrolledOpen = activeAccordion === 'enrolled';
  const candidatesOpen = activeAccordion === 'candidates';

  useEffect(() => {
    if (candidatesOpen && !candidateItems.length && !candidateLoading) {
      void refreshCandidates();
    }
  }, [candidatesOpen, candidateItems.length, candidateLoading, refreshCandidates]);

  const candidateSelectedCount = candidateSelection.size;

  return (
    <ScrollView
      style={{ flex:1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding:16, paddingBottom:24, gap:12 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:18 }}>Enrollments</Text>
      <View style={{ borderColor: colors.borderSubtle, borderWidth:1, borderRadius:12, padding:12, gap:12, backgroundColor: colors.surface }}>
        <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', gap:12 }}>
          <View style={{ flex:1 }}>
            <Text style={{ color: colors.charcoal, fontWeight:'600' }}>Enrolled filters</Text>
            <Text style={{ color: colors.textMuted, fontSize:12 }}>Search or narrow the list of currently enrolled students.</Text>
          </View>
          <Button
            title={enrolledOpen ? 'Hide' : 'Show'}
            variant='outline'
            size='sm'
            onPress={() => toggleAccordion('enrolled')}
            style={{ minWidth: 100 }}
          />
        </View>
        {enrolledOpen ? (
          <>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder='Search by name or student ID'
              placeholderTextColor={colors.textMuted}
              style={{ backgroundColor: colors.bg, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal }}
            />
            <Select
              label="Department"
              placeholder="All departments"
              value={department ?? null}
              options={departmentOptions}
              onChange={(val) => setDepartment(val)}
              className="w-full"
            />
            <Select
              label="Academic Year / Batch"
              placeholder="All years"
              value={batch ?? null}
              options={academicYearOptions}
              onChange={(val) => setBatch(val)}
              className="w-full"
            />
            <Select
              label="Gender"
              placeholder="All genders"
              value={gender ?? null}
              options={genderOptions}
              onChange={(val) => setGender(val)}
              className="w-full"
            />
            <View style={{ flexDirection:'row', gap:8 }}>
              <Button title='Apply filters' onPress={handleApplyFilters} style={{ flex:1 }} />
              <Button title='Reset' variant='ghost' onPress={handleResetFilters} style={{ flex:1 }} />
            </View>
          </>
        ) : null}
      </View>
      <View style={{ borderColor: colors.borderSubtle, borderWidth:1, borderRadius:12, padding:12, gap:12, backgroundColor: colors.surface }}>
        <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', gap:12 }}>
          <View style={{ flex:1 }}>
            <Text style={{ color: colors.charcoal, fontWeight:'600' }}>Unenrolled students</Text>
            <Text style={{ color: colors.textMuted, fontSize:12 }}>Browse filtered candidates who are not yet enrolled to add them quickly.</Text>
          </View>
          <Button
            title={candidatesOpen ? 'Hide' : 'Browse'}
            variant='outline'
            size='sm'
            onPress={() => toggleAccordion('candidates')}
            style={{ minWidth: 100 }}
          />
        </View>
        {candidatesOpen ? (
          <>
            <TextInput
              value={candidateSearch}
              onChangeText={setCandidateSearch}
              placeholder='Search by name or student ID'
              placeholderTextColor={colors.textMuted}
              style={{ backgroundColor: colors.bg, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal }}
            />
            <Select
              label="Department"
              placeholder="All departments"
              value={candidateDepartment ?? null}
              options={departmentOptions}
              onChange={(val) => setCandidateDepartment(val)}
              className="w-full"
            />
            <Select
              label="Academic Year / Batch"
              placeholder="All years"
              value={candidateBatch ?? null}
              options={academicYearOptions}
              onChange={(val) => setCandidateBatch(val)}
              className="w-full"
            />
            <Select
              label="Gender"
              placeholder="All genders"
              value={candidateGender ?? null}
              options={genderOptions}
              onChange={(val) => setCandidateGender(val)}
              className="w-full"
            />
            <TextInput
              value={candidateLimit}
              onChangeText={(val) => setCandidateLimit(val.replace(/[^0-9]/g, ''))}
              placeholder='Result limit (max 200)'
              placeholderTextColor={colors.textMuted}
              keyboardType='number-pad'
              style={{ backgroundColor: colors.bg, borderColor: colors.borderSubtle, borderWidth:1, padding:10, borderRadius:8, color: colors.charcoal }}
            />
            <View style={{ flexDirection:'row', gap:8 }}>
              <Button title='Find candidates' onPress={() => { void refreshCandidates(); }} style={{ flex:1 }} loading={candidateLoading} />
              <Button title='Reset' variant='ghost' onPress={() => { handleResetCandidateFilters(); }} style={{ flex:1 }} />
            </View>
            <View style={{ borderColor: colors.borderSubtle, borderWidth:1, borderRadius:10, backgroundColor: colors.bg }}>
              {candidateLoading ? (
                <View style={{ padding:16 }}>
                  <ActivityIndicator />
                </View>
              ) : candidateItems.length === 0 ? (
                <Text style={{ color: colors.textMuted, padding:16 }}>No unenrolled students match the current filters.</Text>
              ) : (
                candidateItems.map((candidate, idx) => {
                  const selected = candidateSelection.has(candidate.student_id);
                  const isLast = idx === candidateItems.length - 1;
                  return (
                    <Pressable
                      key={candidate.student_id}
                      onPress={() => toggleCandidateSelection(candidate.student_id)}
                      style={{
                        flexDirection:'row',
                        justifyContent:'space-between',
                        gap:12,
                        paddingVertical:10,
                        paddingHorizontal:12,
                        borderBottomWidth: isLast ? 0 : 1,
                        borderBottomColor: colors.borderSubtle,
                        backgroundColor: selected ? colors.surfacePressed : 'transparent',
                      }}
                    >
                      <View style={{ flex:1 }}>
                        <Text style={{ color: colors.charcoal, fontWeight:'600' }}>{candidate.student_name || candidate.student_id}</Text>
                        <Text style={{ color: colors.textMuted, fontSize:12 }}>{formatMetaLine(candidate)}</Text>
                      </View>
                      {selected ? <Text style={{ color: colors.primary, fontWeight:'600' }}>Selected</Text> : <Text style={{ color: colors.textMuted }}>Tap to select</Text>}
                    </Pressable>
                  );
                })
              )}
            </View>
            <Button
              title={candidateSelectedCount ? `Add ${candidateSelectedCount} selected` : 'Add selected'}
              onPress={() => { void handleAddSelectedCandidates(); }}
              disabled={!candidateSelectedCount || addingCandidates}
              loading={addingCandidates}
            />
          </>
        ) : null}
      </View>
      {loading ? <ActivityIndicator/> : null}
      {!loading && items.length === 0 ? <Text style={{ color: colors.textMuted }}>None yet.</Text> : null}
      {items.map(e => (
        <View key={e.id || e.student_id} style={{ paddingVertical:10, borderBottomColor: colors.borderSubtle, borderBottomWidth:1, flexDirection:'row', justifyContent:'space-between', gap:12 }}>
          <View style={{ flex:1 }}>
            <Text style={{ color: colors.charcoal, fontWeight:'600' }}>{e.student_name || e.student_id}</Text>
            <Text style={{ color: colors.textMuted, fontSize:12 }}>{formatMetaLine(e)}</Text>
            <Text style={{ color: colors.textMuted, fontSize:12 }}>
              {`Enrolled ${formatDate(e.enrolled_at) ?? '—'}`}
            </Text>
          </View>
          <Pressable onPress={async () => { if (!token || !courseId || !e.id) return; await removeEnrollment(token, courseId, e.id); await refresh(); }}>
            <Text style={{ color: colors.danger, fontSize:12 }}>Remove</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}
