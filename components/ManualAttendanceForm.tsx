import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  Pressable,
  Alert,
  TextInput,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useQueryClient } from '@tanstack/react-query';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { getMarkingRoster, markAttendanceManual } from '@/services/attendance';
import { invalidateAttendanceInClient } from '@/services/cache/invalidate-attendance';
import { getCourseOfferings } from '@/services/courses';
import { listUpcomingEvents } from '@/services/events/events';
import { apiGet } from '@/services/api/client';
import type { ManualMarkResult, ManualOutcome } from '@/schemas/attendance';
import { errorMessage } from '@/utils/error-message';
import { formatBatchAndYear } from '@/utils/ethiopian-calendar';

interface Course {
  id: string;
  title: string;
  code: string;
  status: string;
}

interface OfferingOption {
  id: string;
  label?: string | null;
  cohort?: string | null;
}

interface WeekOption {
  id: string;
  week_number: number;
  title?: string | null;
}

interface EventOption {
  id: string;
  title: string;
  starts_at: string;
  location?: string | null;
}

interface Student {
  member_id?: string | null;
  id: string;
  full_name: string;
  batch_year?: number | null;
  year_of_study?: number | null;
  already_marked?: boolean;
}

export type ForcedTarget =
  | { type: 'offering'; id: string; week_id?: string; title: string }
  | { type: 'event'; id: string; title: string };

interface ManualAttendanceFormProps {
  visible: boolean;
  onClose: () => void;
  token: string;
  forcedTarget?: ForcedTarget;
}

const OUTCOME_META: Record<ManualOutcome, { label: string; colorKey: 'successText' | 'primary' | 'danger' | 'textMuted' }> = {
  marked: { label: 'Marked', colorKey: 'successText' },
  already_marked: { label: 'Already marked', colorKey: 'primary' },
  not_registered: { label: 'Not registered', colorKey: 'danger' },
  student_not_found: { label: 'Student not found', colorKey: 'textMuted' },
};

export default function ManualAttendanceForm({
  visible,
  onClose,
  token,
  forcedTarget: target,
}: ManualAttendanceFormProps) {
  const { colors } = useThemeTokens();
  const client = useQueryClient();

  // Screens build this object on every draw. Keep the same one until the target really changes, or the
  // form would reload and lose its results each time the screen behind it refreshes.
  const targetKey = target ? JSON.stringify(target) : '';
  const forcedTarget = useMemo<ForcedTarget | undefined>(
    () => (targetKey ? JSON.parse(targetKey) : undefined),
    [targetKey],
  );

  const [targetType, setTargetType] = useState<'offering' | 'event' | null>(
    forcedTarget ? forcedTarget.type : null
  );
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedOfferingId, setSelectedOfferingId] = useState<string | null>(
    forcedTarget?.type === 'offering' ? forcedTarget.id : null
  );
  const [selectedWeekId, setSelectedWeekId] = useState<string | null>(
    forcedTarget?.type === 'offering' ? (forcedTarget.week_id ?? null) : null
  );
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    forcedTarget?.type === 'event' ? forcedTarget.id : null
  );
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());

  const [courses, setCourses] = useState<Course[]>([]);
  const [offerings, setOfferings] = useState<OfferingOption[]>([]);
  const [weeks, setWeeks] = useState<WeekOption[]>([]);
  const [events, setEvents] = useState<EventOption[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [results, setResults] = useState<ManualMarkResult[] | null>(null);

  const [loadingCourses, setLoadingCourses] = useState(false);
  const [loadingOfferings, setLoadingOfferings] = useState(false);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [studentSearch, setStudentSearch] = useState('');
  const [rosterError, setRosterError] = useState<string | null>(null);
  /** Raised to load the list again: after marking, or when the user retries. */
  const [rosterRound, setRosterRound] = useState(0);

  const studentNameById = useMemo(() => {
    const map: Record<string, string> = {};
    students.forEach(s => {
      map[s.id] = s.full_name;
    });
    return map;
  }, [students]);

  const loadCourses = async () => {
    if (!token) return;
    setLoadingCourses(true);
    try {
      const data = await apiGet<{ items?: Course[] }>('/courses/', token);
      setCourses(data.items || []);
    } catch (error: any) {
      console.error('Failed to load courses:', error);
      Alert.alert('Error', error?.message || 'Failed to load courses');
    } finally {
      setLoadingCourses(false);
    }
  };

  const loadEvents = async () => {
    if (!token) return;
    setLoadingEvents(true);
    try {
      const data = await listUpcomingEvents({ days: 30, limit: 50 }, token);
      setEvents(data.items || []);
    } catch (error: any) {
      console.error('Failed to load events:', error);
      Alert.alert('Error', error?.message || 'Failed to load events');
    } finally {
      setLoadingEvents(false);
    }
  };

  // Load offerings when a course is selected in standalone mode
  useEffect(() => {
    if (!visible || forcedTarget || !token || !selectedCourseId) {
      if (!forcedTarget) setOfferings([]);
      return;
    }
    let active = true;
    setLoadingOfferings(true);
    getCourseOfferings(selectedCourseId, token)
      .then(list => {
        if (!active) return;
        setOfferings(list || []);
        setSelectedOfferingId(list?.[0]?.id ?? null);
        setSelectedWeekId(null);
      })
      .catch(() => {
        if (active) setOfferings([]);
      })
      .finally(() => {
        if (active) setLoadingOfferings(false);
      });
    return () => {
      active = false;
    };
  }, [visible, forcedTarget, token, selectedCourseId]);

  // A choice belongs to one target. Drop it, and the old list, as soon as the target changes, so students
  // picked for one event, offering or week are never marked in another.
  useEffect(() => {
    setSelectedStudents(new Set());
    setStudents([]);
  }, [targetType, selectedOfferingId, selectedWeekId, selectedEventId]);
  useEffect(() => {
    setWeeks([]);
  }, [selectedOfferingId]);

  // Who can be marked depends on the target: a run's registered students, or for an event every active one.
  // Every staff role that may mark can read this list; the full student list is for admins only.
  useEffect(() => {
    if (!visible || !token) return;
    const isOffering = targetType === 'offering' && selectedOfferingId;
    const isEvent = targetType === 'event' && selectedEventId;
    if (!isOffering && !isEvent) return;
    let active = true;
    setLoadingStudents(true);
    setRosterError(null);
    getMarkingRoster(
      token,
      isOffering
        ? { course_offering_id: selectedOfferingId, week_id: selectedWeekId ?? undefined }
        : { event_id: selectedEventId! },
    )
      .then(roster => {
        if (!active) return;
        setWeeks(roster.weeks);
        setStudents(roster.students.map(s => ({ ...s, full_name: s.full_name || s.member_id || s.id })));
      })
      .catch(error => {
        if (!active) return;
        // Nobody can see or change a choice without the list, so it must not stay ready to send.
        setSelectedStudents(new Set());
        setStudents([]);
        setRosterError(errorMessage(error, 'Failed to load students.'));
      })
      .finally(() => {
        if (active) setLoadingStudents(false);
      });
    return () => {
      active = false;
    };
  }, [visible, token, targetType, selectedOfferingId, selectedWeekId, selectedEventId, rosterRound]);

  const batches = useMemo(
    () => Array.from(new Set(students.map(s => s.batch_year).filter((b): b is number => typeof b === 'number')))
      .sort((a, b) => b - a),
    [students],
  );

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      student =>
        student.full_name.toLowerCase().includes(q) ||
        student.member_id?.toLowerCase().includes(q) ||
        (student.batch_year != null && String(student.batch_year).includes(q))
    );
  }, [studentSearch, students]);

  // Sync forced target and load catalogs on open
  useEffect(() => {
    if (!visible) return;
    setResults(null);
    if (forcedTarget) {
      setTargetType(forcedTarget.type);
      if (forcedTarget.type === 'offering') {
        setSelectedOfferingId(forcedTarget.id);
        setSelectedWeekId(forcedTarget.week_id ?? null);
        setSelectedEventId(null);
      } else {
        setSelectedEventId(forcedTarget.id);
        setSelectedOfferingId(null);
        setSelectedWeekId(null);
      }
    } else {
      void loadCourses();
      void loadEvents();
    }
  }, [visible, forcedTarget]);

  const resetSelection = () => {
    setTargetType(forcedTarget ? forcedTarget.type : null);
    setSelectedCourseId(null);
    setSelectedOfferingId(forcedTarget?.type === 'offering' ? forcedTarget.id : null);
    setSelectedWeekId(forcedTarget?.type === 'offering' ? (forcedTarget.week_id ?? null) : null);
    setSelectedEventId(forcedTarget?.type === 'event' ? forcedTarget.id : null);
    setSelectedStudents(new Set());
    setStudentSearch('');
    setResults(null);
  };

  const handleClose = () => {
    resetSelection();
    onClose();
  };

  const handleMarkMore = () => {
    setSelectedStudents(new Set());
    setResults(null);
    setRosterRound(round => round + 1);
  };

  const toggleStudent = (studentId: string) => {
    const next = new Set(selectedStudents);
    if (next.has(studentId)) next.delete(studentId);
    else next.add(studentId);
    setSelectedStudents(next);
  };

  const selectStudents = (chosen: Student[]) => {
    const next = new Set(selectedStudents);
    chosen.filter(student => !student.already_marked).forEach(student => next.add(student.id));
    setSelectedStudents(next);
  };

  const clearAllStudents = () => {
    setSelectedStudents(new Set());
  };

  const selectBatch = (batchYear: number) => {
    selectStudents(students.filter(student => student.batch_year === batchYear));
  };

  const hasValidTarget =
    (targetType === 'event' && Boolean(selectedEventId)) ||
    (targetType === 'offering' && Boolean(selectedOfferingId) && Boolean(selectedWeekId));

  const handleSubmit = async () => {
    if (loadingStudents || rosterError) return;
    if (!token || selectedStudents.size === 0) {
      Alert.alert('Error', 'Please select a target and at least one student');
      return;
    }

    let payload:
      | { course_offering_id: string; week_id: string; student_ids: string[] }
      | { event_id: string; student_ids: string[] };

    if (targetType === 'event' && selectedEventId) {
      payload = {
        event_id: selectedEventId,
        student_ids: Array.from(selectedStudents),
      };
    } else if (targetType === 'offering' && selectedOfferingId && selectedWeekId) {
      payload = {
        course_offering_id: selectedOfferingId,
        week_id: selectedWeekId,
        student_ids: Array.from(selectedStudents),
      };
    } else {
      Alert.alert(
        'Select Target',
        targetType === 'offering'
          ? 'Please select an offering and week before marking attendance.'
          : 'Please select a target before marking attendance.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const outcomes = await markAttendanceManual(token, payload);
      invalidateAttendanceInClient(client);
      setResults(outcomes);
    } catch (error: any) {
      console.error('Failed to mark attendance:', error);
      Alert.alert('Error', error?.message || 'Failed to mark attendance');
    } finally {
      setSubmitting(false);
    }
  };

  const getSelectedTargetTitle = () => {
    if (forcedTarget) return forcedTarget.title;
    if (targetType === 'event' && selectedEventId) {
      const event = events.find(e => e.id === selectedEventId);
      return event ? event.title : `Event ${selectedEventId}`;
    }
    if (targetType === 'offering' && selectedOfferingId) {
      const offering = offerings.find(o => o.id === selectedOfferingId);
      const label = offering?.label || offering?.cohort || `Offering ${selectedOfferingId}`;
      const wk = weeks.find(w => w.id === selectedWeekId);
      return wk ? `${label} · Week ${wk.week_number}` : label;
    }
    return '';
  };

  const needsWeekPicker =
    targetType === 'offering' &&
    Boolean(selectedOfferingId) &&
    !(forcedTarget?.type === 'offering' && forcedTarget.week_id);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        <LinearGradient
          colors={[colors.primary, colors.primaryHover]}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <Ionicons name="people" size={24} color={colors.surface} />
              <Text style={[styles.headerTitle, { color: colors.surface }]}>
                Manual Attendance
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.surface} />
            </Pressable>
          </View>
        </LinearGradient>

        <ScrollView keyboardShouldPersistTaps="handled" style={styles.content} contentContainerStyle={styles.contentContainer}>
          {results ? (
            <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                Attendance Results ({results.length})
              </Text>
              <View style={styles.resultsList}>
                {results.map((item, idx) => {
                  const meta = OUTCOME_META[item.outcome];
                  const badgeColor = colors[meta.colorKey];
                  const name = studentNameById[item.student_id] || item.student_id;
                  return (
                    <View
                      key={`${item.student_id}-${idx}`}
                      style={[styles.resultRow, { borderColor: colors.borderSubtle }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.studentName, { color: colors.charcoal }]}>
                          {name}
                        </Text>
                      </View>
                      <View style={[styles.outcomeBadge, { backgroundColor: badgeColor + '20' }]}>
                        <Text style={[styles.outcomeBadgeText, { color: badgeColor }]}>
                          {meta.label}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
              <View style={styles.resultActions}>
                <Button title="Mark More" variant="outline" onPress={handleMarkMore} style={{ flex: 1 }} />
                <Button title="Done" onPress={handleClose} style={{ flex: 1 }} />
              </View>
            </Card>
          ) : (
            <>
              {!forcedTarget && (
                <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                  <Text style={[styles.sectionTitle, { color: colors.primary }]}>1. Select Target Type</Text>
                  <View style={styles.targetTypeButtons}>
                    <Pressable
                      onPress={() => {
                        setTargetType('offering');
                        setSelectedEventId(null);
                      }}
                      style={[
                        styles.targetTypeButton,
                        {
                          backgroundColor: targetType === 'offering' ? colors.primary + '20' : colors.surfaceAlt,
                          borderColor: targetType === 'offering' ? colors.primary : colors.borderSubtle,
                        },
                      ]}
                    >
                      <Ionicons name="school" size={20} color={targetType === 'offering' ? colors.primary : colors.textMuted} />
                      <Text style={[styles.targetTypeText, { color: targetType === 'offering' ? colors.primary : colors.textMuted }]}>
                        Course Week
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setTargetType('event');
                        setSelectedCourseId(null);
                        setSelectedOfferingId(null);
                        setSelectedWeekId(null);
                      }}
                      style={[
                        styles.targetTypeButton,
                        {
                          backgroundColor: targetType === 'event' ? colors.primary + '20' : colors.surfaceAlt,
                          borderColor: targetType === 'event' ? colors.primary : colors.borderSubtle,
                        },
                      ]}
                    >
                      <Ionicons name="calendar" size={20} color={targetType === 'event' ? colors.primary : colors.textMuted} />
                      <Text style={[styles.targetTypeText, { color: targetType === 'event' ? colors.primary : colors.textMuted }]}>
                        Event
                      </Text>
                    </Pressable>
                  </View>
                </Card>
              )}

              {targetType === 'offering' && !forcedTarget && (
                <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                  <Text style={[styles.sectionTitle, { color: colors.primary }]}>2. Select Course & Offering</Text>
                  {loadingCourses ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <ScrollView keyboardShouldPersistTaps="handled" style={styles.targetList} nestedScrollEnabled>
                      {courses.map(course => (
                        <Pressable
                          key={course.id}
                          onPress={() => {
                            setSelectedCourseId(course.id);
                            setSelectedOfferingId(null);
                            setSelectedWeekId(null);
                          }}
                          style={[
                            styles.targetItem,
                            {
                              backgroundColor: selectedCourseId === course.id ? colors.primary + '10' : 'transparent',
                              borderColor: selectedCourseId === course.id ? colors.primary : colors.borderSubtle,
                            },
                          ]}
                        >
                          <View style={styles.targetItemContent}>
                            <Text style={[styles.targetItemTitle, { color: colors.charcoal }]}>
                              {course.code}
                            </Text>
                            <Text style={[styles.targetItemSubtitle, { color: colors.textMuted }]}>
                              {course.title}
                            </Text>
                          </View>
                          {selectedCourseId === course.id && (
                            <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                          )}
                        </Pressable>
                      ))}
                    </ScrollView>
                  )}

                  {selectedCourseId && (
                    <View style={{ marginTop: 12 }}>
                      <Text style={[styles.subLabel, { color: colors.charcoal }]}>Offering</Text>
                      {loadingOfferings ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : offerings.length === 0 ? (
                        <Text style={[styles.studentDetails, { color: colors.textMuted }]}>
                          No offerings found for this course.
                        </Text>
                      ) : (
                        <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                          {offerings.map(o => (
                            <Pressable
                              key={o.id}
                              onPress={() => {
                                setSelectedOfferingId(o.id);
                                setSelectedWeekId(null);
                              }}
                              style={[
                                styles.chip,
                                {
                                  borderColor: o.id === selectedOfferingId ? colors.primary : colors.borderSubtle,
                                  backgroundColor: o.id === selectedOfferingId ? colors.primary : colors.surfaceAlt,
                                },
                              ]}
                            >
                              <Text style={{ color: o.id === selectedOfferingId ? colors.bg : colors.charcoal, fontWeight: '600' }}>
                                {o.label || o.cohort || o.id.slice(0, 6)}
                              </Text>
                            </Pressable>
                          ))}
                        </ScrollView>
                      )}
                    </View>
                  )}
                </Card>
              )}

              {needsWeekPicker && (
                <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                  <Text style={[styles.sectionTitle, { color: colors.primary }]}>Select Week (required)</Text>
                  {loadingStudents && weeks.length === 0 ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : weeks.length === 0 && rosterError ? (
                    <LoadError message={rosterError} onRetry={() => setRosterRound(round => round + 1)} />
                  ) : weeks.length === 0 ? (
                    <Text style={[styles.studentDetails, { color: colors.danger }]}>
                      This offering has no weeks yet.
                    </Text>
                  ) : (
                    <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                      {weeks.map(w => (
                        <Pressable
                          key={w.id}
                          onPress={() => setSelectedWeekId(w.id)}
                          style={[
                            styles.chip,
                            {
                              borderColor: w.id === selectedWeekId ? colors.primary : colors.borderSubtle,
                              backgroundColor: w.id === selectedWeekId ? colors.primary : colors.surfaceAlt,
                            },
                          ]}
                        >
                          <Text style={{ color: w.id === selectedWeekId ? colors.bg : colors.charcoal, fontWeight: '600' }}>
                            Week {w.week_number}
                          </Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  )}
                </Card>
              )}

              {targetType === 'event' && !forcedTarget && (
                <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                  <Text style={[styles.sectionTitle, { color: colors.primary }]}>2. Select Event</Text>
                  {loadingEvents ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <ScrollView keyboardShouldPersistTaps="handled" style={styles.targetList} nestedScrollEnabled>
                      {events.map(event => (
                        <Pressable
                          key={event.id}
                          onPress={() => setSelectedEventId(event.id)}
                          style={[
                            styles.targetItem,
                            {
                              backgroundColor: selectedEventId === event.id ? colors.primary + '10' : 'transparent',
                              borderColor: selectedEventId === event.id ? colors.primary : colors.borderSubtle,
                            },
                          ]}
                        >
                          <View style={styles.targetItemContent}>
                            <Text style={[styles.targetItemTitle, { color: colors.charcoal }]}>
                              {event.title}
                            </Text>
                            <Text style={[styles.targetItemSubtitle, { color: colors.textMuted }]}>
                              {new Date(event.starts_at).toLocaleDateString()} at {new Date(event.starts_at).toLocaleTimeString()}
                            </Text>
                            {event.location && (
                              <Text style={[styles.targetItemLocation, { color: colors.textMuted }]}>
                                📍 {event.location}
                              </Text>
                            )}
                          </View>
                          {selectedEventId === event.id && (
                            <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                          )}
                        </Pressable>
                      ))}
                    </ScrollView>
                  )}
                </Card>
              )}

              {hasValidTarget && (
                <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                  <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                    {forcedTarget ? '' : '3. '}Select Students ({selectedStudents.size} selected)
                  </Text>

                  <TextInput
                    accessibilityLabel="Search students"
                    placeholder="Search students..."
                    value={studentSearch}
                    onChangeText={setStudentSearch}
                    style={[
                      styles.searchInput,
                      {
                        backgroundColor: colors.surfaceAlt,
                        borderColor: colors.borderSubtle,
                        color: colors.charcoal,
                      },
                    ]}
                    placeholderTextColor={colors.textMuted}
                  />

                  <View style={styles.bulkActions}>
                    <Pressable onPress={() => selectStudents(filteredStudents)} style={styles.bulkButton}>
                      <Text style={[styles.bulkButtonText, { color: colors.primary }]}>
                        Select All Visible
                      </Text>
                    </Pressable>
                    <Pressable onPress={clearAllStudents} style={styles.bulkButton}>
                      <Text style={[styles.bulkButtonText, { color: colors.danger }]}>
                        Clear All
                      </Text>
                    </Pressable>
                  </View>

                  <View style={styles.yearFilters}>
                    {batches.map(batch => (
                      <Pressable
                        key={batch}
                        accessibilityRole="button"
                        accessibilityLabel={`Select batch ${batch}`}
                        onPress={() => selectBatch(batch)}
                        style={[styles.yearButton, { backgroundColor: colors.primary + '20' }]}
                      >
                        <Text style={[styles.yearButtonText, { color: colors.primary }]}>Batch {batch}</Text>
                      </Pressable>
                    ))}
                  </View>

                  {loadingStudents ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : rosterError ? (
                    <LoadError message={rosterError} onRetry={() => setRosterRound(round => round + 1)} />
                  ) : students.length === 0 ? (
                    <Text style={[styles.studentDetails, { color: colors.textMuted }]}>
                      {targetType === 'offering'
                        ? 'Nobody is registered for this course run yet.'
                        : 'There are no active students yet.'}
                    </Text>
                  ) : filteredStudents.length === 0 ? (
                    <Text style={[styles.studentDetails, { color: colors.textMuted }]}>No student matches your search.</Text>
                  ) : (
                    <ScrollView keyboardShouldPersistTaps="handled" style={styles.studentsList} nestedScrollEnabled>
                      {filteredStudents.map(student => (
                        <Pressable
                          key={student.id}
                          onPress={() => toggleStudent(student.id)}
                          style={[
                            styles.studentItem,
                            {
                              backgroundColor: selectedStudents.has(student.id) ? colors.primary + '10' : 'transparent',
                              borderColor: selectedStudents.has(student.id) ? colors.primary : colors.borderSubtle,
                            },
                          ]}
                        >
                          <View style={styles.studentItemContent}>
                            <Text style={[styles.studentName, { color: colors.charcoal }]}>
                              {student.full_name}
                            </Text>
                            <Text style={[styles.studentDetails, { color: colors.textMuted }]}>
                              {formatBatchAndYear(student.batch_year, student.year_of_study) || 'No batch'}
                              {student.member_id ? ` • ${student.member_id}` : ''}
                              {student.already_marked ? ' • Already marked' : ''}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.checkbox,
                              {
                                backgroundColor: selectedStudents.has(student.id) ? colors.primary : 'transparent',
                                borderColor: colors.primary,
                              },
                            ]}
                          >
                            {selectedStudents.has(student.id) && (
                              <Ionicons name="checkmark" size={16} color={colors.surface} />
                            )}
                          </View>
                        </Pressable>
                      ))}
                    </ScrollView>
                  )}
                </Card>
              )}

              {hasValidTarget && selectedStudents.size > 0 && (
                <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
                  <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                    Summary
                  </Text>
                  <Text style={[styles.summaryText, { color: colors.charcoal }]}>
                    Target: {getSelectedTargetTitle()}
                  </Text>
                  <Text style={[styles.summaryText, { color: colors.charcoal }]}>
                    Students: {selectedStudents.size} selected
                  </Text>
                </Card>
              )}
            </>
          )}
        </ScrollView>

        {!results && hasValidTarget && selectedStudents.size > 0 && (
          <View style={[styles.footer, { backgroundColor: colors.surface }]}>
            <Button
              title={submitting ? 'Marking Attendance...' : 'Mark Attendance'}
              onPress={handleSubmit}
              loading={submitting}
              disabled={submitting || loadingStudents || Boolean(rosterError)}
              style={styles.submitButton}
            />
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 20, paddingBottom: 20, paddingHorizontal: 20 },
  headerContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '600', marginLeft: 12 },
  closeButton: { padding: 8 },
  content: { flex: 1 },
  contentContainer: { padding: 20 },
  card: { marginBottom: 20, padding: 20, borderRadius: 16, borderWidth: 1 },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 16 },
  subLabel: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1 },
  targetTypeButtons: { flexDirection: 'row', gap: 12 },
  targetTypeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    gap: 8,
  },
  targetTypeText: { fontSize: 16, fontWeight: '500' },
  targetList: { maxHeight: 200 },
  targetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  targetItemContent: { flex: 1 },
  targetItemTitle: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  targetItemSubtitle: { fontSize: 14 },
  targetItemLocation: { fontSize: 12, marginTop: 2 },
  searchInput: { borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 16, marginBottom: 16 },
  bulkActions: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  bulkButton: { padding: 8 },
  bulkButtonText: { fontSize: 14, fontWeight: '500' },
  yearFilters: { flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' },
  yearButton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  yearButtonText: { fontSize: 12, fontWeight: '500', textTransform: 'capitalize' },
  studentsList: { maxHeight: 300 },
  studentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  studentItemContent: { flex: 1 },
  studentName: { fontSize: 16, fontWeight: '500', marginBottom: 2 },
  studentDetails: { fontSize: 12 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsList: { gap: 10, marginBottom: 16 },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  outcomeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  outcomeBadgeText: { fontSize: 12, fontWeight: '600' },
  resultActions: { flexDirection: 'row', gap: 12 },
  summaryText: { fontSize: 14, marginBottom: 4 },
  footer: { padding: 20, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  submitButton: { borderRadius: 12 },
});
