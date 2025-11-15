import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  Modal, 
  ScrollView, 
  Pressable, 
  Alert, 
  TextInput,
  ActivityIndicator,
  StyleSheet 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { markAttendanceManual } from '@/services/attendance';
import type { AttendanceResponse } from '@/schemas/attendance';

interface Course {
  id: string;
  title: string;
  code: string;
  status: string;
}

interface Event {
  id: string;
  title: string;
  starts_at: string;
  location?: string;
}

interface Student {
  id: string;
  full_name: string;
  academic_year?: string;
  email?: string;
}

interface ForcedTarget {
  type: 'course' | 'event' | 'offering';
  id: string;
  week_id?: string;
}

interface ManualAttendanceFormProps {
  visible: boolean;
  onClose: () => void;
  token: string;
  forcedTarget?: ForcedTarget;
}

export default function ManualAttendanceForm({ 
  visible, 
  onClose, 
  token,
  forcedTarget,
}: ManualAttendanceFormProps) {
  const { colors } = useThemeTokens();
  
  // Form state
  const [targetType, setTargetType] = useState<'course' | 'event' | 'offering' | null>(forcedTarget ? forcedTarget.type : null);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(forcedTarget ? forcedTarget.id : null);
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  
  // Data state
  const [courses, setCourses] = useState<Course[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  
  // UI state
  const [loading, setLoading] = useState(false);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Search state
  const [studentSearch, setStudentSearch] = useState('');
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);

  // Load courses
  const loadCourses = async () => {
    if (!token) return;
    setLoadingCourses(true);
    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL}/courses/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to load courses');
      const data = await response.json();
      setCourses(data.items || []);
    } catch (error: any) {
      console.error('Failed to load courses:', error);
      Alert.alert('Error', 'Failed to load courses');
    } finally {
      setLoadingCourses(false);
    }
  };

  // Load events
  const loadEvents = async () => {
    if (!token) return;
    setLoadingEvents(true);
    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL}/events/upcoming?days=30&limit=50`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to load events');
      const data = await response.json();
      setEvents(data.items || []);
    } catch (error: any) {
      console.error('Failed to load events:', error);
      Alert.alert('Error', 'Failed to load events');
    } finally {
      setLoadingEvents(false);
    }
  };

  // Load students
  const loadStudents = async () => {
    if (!token) return;
    setLoadingStudents(true);
    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL}/students/?limit=200`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to load students');
      const data = await response.json();
      setStudents(data.items || []);
      setFilteredStudents(data.items || []);
    } catch (error: any) {
      console.error('Failed to load students:', error);
      Alert.alert('Error', 'Failed to load students');
    } finally {
      setLoadingStudents(false);
    }
  };

  // Filter students based on search
  useEffect(() => {
    if (!studentSearch.trim()) {
      setFilteredStudents(students);
    } else {
      const filtered = students.filter(student =>
        student.full_name.toLowerCase().includes(studentSearch.toLowerCase()) ||
        student.id.toLowerCase().includes(studentSearch.toLowerCase()) ||
        (student.academic_year && student.academic_year.toLowerCase().includes(studentSearch.toLowerCase()))
      );
      setFilteredStudents(filtered);
    }
  }, [studentSearch, students]);

  // Load data when modal opens
  useEffect(() => {
    if (visible) {
      // When target is forced (e.g., offering + week from admin tab), skip loading course/event catalogs
      if (!forcedTarget) {
        loadCourses();
        loadEvents();
      }
      loadStudents();
    }
  }, [visible, forcedTarget]);

  const handleClose = () => {
    setTargetType(forcedTarget ? forcedTarget.type : null);
    setSelectedTargetId(forcedTarget ? forcedTarget.id : null);
    setSelectedStudents(new Set());
    setStudentSearch('');
    onClose();
  };

  const toggleStudent = (studentId: string) => {
    const newSelected = new Set(selectedStudents);
    if (newSelected.has(studentId)) {
      newSelected.delete(studentId);
    } else {
      newSelected.add(studentId);
    }
    setSelectedStudents(newSelected);
  };

  const selectAllVisibleStudents = () => {
    const newSelected = new Set(selectedStudents);
    filteredStudents.forEach(student => {
      newSelected.add(student.id);
    });
    setSelectedStudents(newSelected);
  };

  const clearAllStudents = () => {
    setSelectedStudents(new Set());
  };

  const selectByYear = (year: string) => {
    const newSelected = new Set(selectedStudents);
    students
      .filter(student => student.academic_year === year)
      .forEach(student => newSelected.add(student.id));
    setSelectedStudents(newSelected);
  };

  const handleSubmit = async () => {
    if (!token || !targetType || !selectedTargetId || selectedStudents.size === 0) {
      Alert.alert('Error', 'Please select a target and at least one student');
      return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        moderator_id: '', // Backend resolves from token
        student_ids: Array.from(selectedStudents),
      };
      if (targetType === 'course') {
        payload.course_id = selectedTargetId;
      } else if (targetType === 'event') {
        payload.event_id = selectedTargetId;
      } else if (targetType === 'offering') {
        payload.course_offering_id = selectedTargetId;
      }
      if (forcedTarget?.week_id) {
        payload.week_id = forcedTarget.week_id;
      }

      const result = await markAttendanceManual(token, payload);
      
      Alert.alert(
        'Success', 
        `Successfully marked attendance for ${result.length} student(s)`,
        [{ text: 'OK', onPress: handleClose }]
      );
    } catch (error: any) {
      console.error('Failed to mark attendance:', error);
      Alert.alert('Error', error.message || 'Failed to mark attendance');
    } finally {
      setSubmitting(false);
    }
  };

  const getSelectedTargetTitle = () => {
    if (!selectedTargetId || !targetType) return '';
    
    if (targetType === 'course') {
      const course = courses.find(c => c.id === selectedTargetId);
      return course ? `${course.code} - ${course.title}` : '';
    } else if (targetType === 'event') {
      const event = events.find(e => e.id === selectedTargetId);
      return event ? event.title : '';
    } else {
      return `Offering ${selectedTargetId}`;
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        
        {/* Header */}
        <LinearGradient
          colors={[colors.accent, colors.primaryHover]}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <Ionicons name="people" size={24} color={colors.surface} />
              <Text style={[styles.headerTitle, { color: colors.surface }]}>
                Manual Attendance
              </Text>
            </View>
            <Pressable onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.surface} />
            </Pressable>
          </View>
        </LinearGradient>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          
          {/* Step 1: Select Target Type (hidden if forced) */}
          {!forcedTarget && (
            <Card style={[styles.card, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>1. Select Target Type</Text>
              <View style={styles.targetTypeButtons}>
                <Pressable
                  onPress={() => { setTargetType('course'); setSelectedTargetId(null); }}
                  style={[styles.targetTypeButton, { backgroundColor: targetType === 'course' ? colors.accent + '20' : colors.surfaceAlt, borderColor: targetType === 'course' ? colors.accent : colors.borderSubtle }]}
                >
                  <Ionicons name="school" size={20} color={targetType === 'course' ? colors.accent : colors.textMuted} />
                  <Text style={[styles.targetTypeText, { color: targetType === 'course' ? colors.accent : colors.textMuted }]}>Course</Text>
                </Pressable>
                <Pressable
                  onPress={() => { setTargetType('event'); setSelectedTargetId(null); }}
                  style={[styles.targetTypeButton, { backgroundColor: targetType === 'event' ? colors.accent + '20' : colors.surfaceAlt, borderColor: targetType === 'event' ? colors.accent : colors.borderSubtle }]}
                >
                  <Ionicons name="calendar" size={20} color={targetType === 'event' ? colors.accent : colors.textMuted} />
                  <Text style={[styles.targetTypeText, { color: targetType === 'event' ? colors.accent : colors.textMuted }]}>Event</Text>
                </Pressable>
              </View>
            </Card>
          )}

          {/* Step 2: Select Specific Target */}
          {targetType && !forcedTarget && (
            <Card style={[styles.card, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                2. Select {targetType === 'course' ? 'Course' : 'Event'}
              </Text>
              
              {targetType === 'course' && (
                <>
                  {loadingCourses ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : (
                    <ScrollView style={styles.targetList} nestedScrollEnabled>
                      {courses.map(course => (
                        <Pressable
                          key={course.id}
                          onPress={() => setSelectedTargetId(course.id)}
                          style={[
                            styles.targetItem,
                            { 
                              backgroundColor: selectedTargetId === course.id ? colors.accent + '10' : 'transparent',
                              borderColor: selectedTargetId === course.id ? colors.accent : colors.borderSubtle
                            }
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
                          {selectedTargetId === course.id && (
                            <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                          )}
                        </Pressable>
                      ))}
                    </ScrollView>
                  )}
                </>
              )}

              {targetType === 'event' && (
                <>
                  {loadingEvents ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : (
                    <ScrollView style={styles.targetList} nestedScrollEnabled>
                      {events.map(event => (
                        <Pressable
                          key={event.id}
                          onPress={() => setSelectedTargetId(event.id)}
                          style={[
                            styles.targetItem,
                            { 
                              backgroundColor: selectedTargetId === event.id ? colors.accent + '10' : 'transparent',
                              borderColor: selectedTargetId === event.id ? colors.accent : colors.borderSubtle
                            }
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
                          {selectedTargetId === event.id && (
                            <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                          )}
                        </Pressable>
                      ))}
                    </ScrollView>
                  )}
                </>
              )}
            </Card>
          )}

          {/* Step 3: Select Students */}
          {(selectedTargetId || forcedTarget) && (
            <Card style={[styles.card, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                3. Select Students ({selectedStudents.size} selected)
              </Text>
              
              {/* Search */}
              <TextInput
                placeholder="Search students..."
                value={studentSearch}
                onChangeText={setStudentSearch}
                style={[styles.searchInput, { 
                  backgroundColor: colors.surfaceAlt, 
                  borderColor: colors.borderSubtle,
                  color: colors.charcoal 
                }]}
                placeholderTextColor={colors.textMuted}
              />

              {/* Bulk Actions */}
              <View style={styles.bulkActions}>
                <Pressable onPress={selectAllVisibleStudents} style={styles.bulkButton}>
                  <Text style={[styles.bulkButtonText, { color: colors.accent }]}>
                    Select All Visible
                  </Text>
                </Pressable>
                <Pressable onPress={clearAllStudents} style={styles.bulkButton}>
                  <Text style={[styles.bulkButtonText, { color: colors.danger }]}>
                    Clear All
                  </Text>
                </Pressable>
              </View>

              {/* Year Filters */}
              <View style={styles.yearFilters}>
                {['freshman', 'sophomore', 'junior', 'senior'].map(year => (
                  <Pressable 
                    key={year}
                    onPress={() => selectByYear(year)}
                    style={[styles.yearButton, { backgroundColor: colors.accent + '20' }]}
                  >
                    <Text style={[styles.yearButtonText, { color: colors.accent }]}>
                      {year}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {/* Students List */}
              {loadingStudents ? (
                <ActivityIndicator size="small" color={colors.accent} />
              ) : (
                <ScrollView style={styles.studentsList} nestedScrollEnabled>
                  {filteredStudents.map(student => (
                    <Pressable
                      key={student.id}
                      onPress={() => toggleStudent(student.id)}
                      style={[
                        styles.studentItem,
                        { 
                          backgroundColor: selectedStudents.has(student.id) ? colors.accent + '10' : 'transparent',
                          borderColor: selectedStudents.has(student.id) ? colors.accent : colors.borderSubtle
                        }
                      ]}
                    >
                      <View style={styles.studentItemContent}>
                        <Text style={[styles.studentName, { color: colors.charcoal }]}>
                          {student.full_name}
                        </Text>
                        <Text style={[styles.studentDetails, { color: colors.textMuted }]}>
                          {student.academic_year || 'No year'} • {student.id}
                        </Text>
                      </View>
                      <View style={[
                        styles.checkbox,
                        { 
                          backgroundColor: selectedStudents.has(student.id) ? colors.accent : 'transparent',
                          borderColor: colors.accent
                        }
                      ]}>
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

          {/* Summary */}
          {(selectedTargetId || forcedTarget) && selectedStudents.size > 0 && (
            <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.accent }]}>
              <Text style={[styles.sectionTitle, { color: colors.accent }]}>
                Summary
              </Text>
              <Text style={[styles.summaryText, { color: colors.charcoal }]}>
                Target: {getSelectedTargetTitle()}
              </Text>
              <Text style={[styles.summaryText, { color: colors.charcoal }]}>
                Students: {selectedStudents.size} selected
              </Text>
              {forcedTarget?.week_id ? (
                <Text style={[styles.summaryText, { color: colors.charcoal }]}>Week: {forcedTarget.week_id}</Text>
              ) : null}
            </Card>
          )}
        </ScrollView>

        {/* Submit Button */}
        {(selectedTargetId || forcedTarget) && selectedStudents.size > 0 && (
          <View style={[styles.footer, { backgroundColor: colors.surface }]}>
            <Button
              title={submitting ? 'Marking Attendance...' : 'Mark Attendance'}
              onPress={handleSubmit}
              loading={submitting}
              disabled={submitting}
              style={styles.submitButton}
            />
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginLeft: 12,
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  card: {
    marginBottom: 20,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  targetTypeButtons: {
    flexDirection: 'row',
    gap: 12,
  },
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
  targetTypeText: {
    fontSize: 16,
    fontWeight: '500',
  },
  targetList: {
    maxHeight: 200,
  },
  targetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  targetItemContent: {
    flex: 1,
  },
  targetItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  targetItemSubtitle: {
    fontSize: 14,
  },
  targetItemLocation: {
    fontSize: 12,
    marginTop: 2,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  bulkActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  bulkButton: {
    padding: 8,
  },
  bulkButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  yearFilters: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  yearButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  yearButtonText: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  studentsList: {
    maxHeight: 300,
  },
  studentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  studentItemContent: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  studentDetails: {
    fontSize: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryText: {
    fontSize: 14,
    marginBottom: 4,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  submitButton: {
    borderRadius: 12,
  },
});