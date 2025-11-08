import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useCourseOffering } from '@/hooks/useCourseOffering';
import { useCourseSchedule } from '@/hooks/useCourseSchedule';
import type {
  AttendanceWindowStatus,
  CourseCurriculumResponse,
  CourseOfferingDetail,
  CourseWeekWithSessions,
  SessionResource,
  SessionWithChapter,
} from '@/services/courses';

const STORAGE_KEY = 'course:lastOfferingByCourse';
type WeeklyModule = CourseCurriculumResponse['weeks'][number];

export interface CourseResourceItem {
  id: string;
  title: string;
  description?: string | null;
  resourceType: SessionResource['resource_type'];
  url?: string | null;
  storagePath?: string | null;
  session: SessionWithChapter['session'];
  chapter: SessionWithChapter['chapter'];
  week: CourseWeekWithSessions['week'];
  blockId: string;
}

interface CourseContextValue {
  courseId: string | null;
  offeringId: string | null;
  setCourse: (courseId: string | null, offeringId?: string | null) => void;
  setOffering: (offeringId: string | null) => void;
  reset: () => void;
  hydrated: boolean;
  offering: CourseOfferingDetail | null;
  offeringLoading: boolean;
  refreshOffering: () => Promise<void>;
  offeringError: Error | null;
  schedule: CourseCurriculumResponse | null;
  scheduleLoading: boolean;
  scheduleError: Error | null;
  refreshSchedule: () => Promise<void>;
  windowStatus: AttendanceWindowStatus | null;
  hasWeeks: boolean;
  weeklyModules: WeeklyModule[];
  currentWindowOpen: boolean;
  sessionMap: Record<string, { week: CourseWeekWithSessions['week']; entry: SessionWithChapter }>;
  currentWeek: CourseWeekWithSessions | null;
  windowStatusSummary: string | null;
  windowStatusRange: string | null;
  resources: CourseResourceItem[];
  hasResources: boolean;
}

const CourseContext = createContext<CourseContextValue | undefined>(undefined);

interface ProviderProps {
  children: React.ReactNode;
}

export function CourseProvider({ children }: ProviderProps): React.ReactElement {
  const [courseId, setCourseId] = useState<string | null>(null);
  const [offeringId, setOfferingId] = useState<string | null>(null);
  const [lastOfferingByCourse, setLastOfferingByCourse] = useState<Record<string, string>>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loadPersistedState = async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            setLastOfferingByCourse(parsed as Record<string, string>);
          }
        }
      } catch (error) {
        console.warn('[CourseContext] Failed to hydrate persisted offering state', error);
      } finally {
        setHydrated(true);
      }
    };

    void loadPersistedState();
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    if (courseId && !offeringId) {
      const stored = lastOfferingByCourse[courseId] ?? null;
      if (stored) {
        setOfferingId(stored);
      }
    }
  }, [courseId, hydrated, lastOfferingByCourse, offeringId]);

  const persistMap = useCallback(async (nextMap: Record<string, string>) => {
    try {
      if (Object.keys(nextMap).length > 0) {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextMap));
      } else {
        await AsyncStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      console.warn('[CourseContext] Failed to persist offering selections', error);
    }
  }, []);

  const setCourse = useCallback((nextCourseId: string | null, nextOfferingId?: string | null) => {
    setCourseId(nextCourseId);
    if (typeof nextOfferingId !== 'undefined') {
      setOfferingId(nextOfferingId ?? null);
      if (nextCourseId) {
        setLastOfferingByCourse((prev) => {
          const next = { ...prev };
          if (nextOfferingId) {
            next[nextCourseId] = nextOfferingId;
          } else {
            delete next[nextCourseId];
          }
          void persistMap(next);
          return next;
        });
      }
    } else if (nextCourseId) {
      const stored = lastOfferingByCourse[nextCourseId] ?? null;
      setOfferingId(stored ?? null);
    } else {
      setOfferingId(null);
    }
  }, [lastOfferingByCourse, persistMap]);

  const updateOffering = useCallback((nextOfferingId: string | null) => {
    setOfferingId(nextOfferingId);
    if (courseId) {
      setLastOfferingByCourse((prev) => {
        const next = { ...prev };
        if (nextOfferingId) {
          next[courseId] = nextOfferingId;
        } else {
          delete next[courseId];
        }
        void persistMap(next);
        return next;
      });
    }
  }, [courseId, persistMap]);

  const reset = useCallback(() => {
    setCourseId(null);
    setOfferingId(null);
  }, []);

  const {
    offering,
    loading: offeringLoading,
    error: offeringError,
    refresh: refreshOffering,
  } = useCourseOffering(offeringId);

  const {
    schedule,
    windowStatus,
    loading: scheduleLoading,
    error: scheduleError,
    refresh: refreshSchedule,
    hasWeeks,
  } = useCourseSchedule(offeringId);

  const weeklyModules = useMemo<WeeklyModule[]>(() => schedule?.weeks ?? [], [schedule]);
  const currentWindowOpen = Boolean(windowStatus?.window_open);

  const sessionMap = useMemo(() => {
    if (!weeklyModules.length) {
      return {} as Record<string, { week: CourseWeekWithSessions['week']; entry: SessionWithChapter }>;
    }
    const map: Record<string, { week: CourseWeekWithSessions['week']; entry: SessionWithChapter }> = {};
    weeklyModules.forEach((module) => {
      module.sessions.forEach((sessionEntry) => {
        map[sessionEntry.session.id] = { week: module.week, entry: sessionEntry };
      });
    });
    return map;
  }, [weeklyModules]);

  const currentWeek = useMemo(() => {
    if (!offering?.upcoming_week_number) {
      return null;
    }
    return weeklyModules.find((module) => module.week.week_number === offering.upcoming_week_number) ?? null;
  }, [offering?.upcoming_week_number, weeklyModules]);

  const formatWindowRange = useCallback((status: AttendanceWindowStatus | null) => {
    if (!status) {
      return null;
    }
    const start = status.window_starts_at instanceof Date ? status.window_starts_at.toLocaleString() : String(status.window_starts_at);
    const end = status.window_ends_at instanceof Date ? status.window_ends_at.toLocaleString() : String(status.window_ends_at);
    return `${start} — ${end} (${status.timezone})`;
  }, []);

  const windowStatusSummary = useMemo(() => {
    if (!windowStatus) {
      return null;
    }
    const stateLabel = windowStatus.window_state ?? (windowStatus.window_open ? 'open' : 'closed');
    const normalized = typeof stateLabel === 'string' ? stateLabel.replace(/_/g, ' ') : '';
    return `Attendance window ${windowStatus.window_open ? 'open' : 'closed'}${normalized ? ` · ${normalized}` : ''}`;
  }, [windowStatus]);

  const windowStatusRange = useMemo(() => formatWindowRange(windowStatus), [formatWindowRange, windowStatus]);

  const resources = useMemo<CourseResourceItem[]>(() => {
    if (!weeklyModules.length) {
      return [];
    }

    const list: CourseResourceItem[] = [];
    weeklyModules.forEach((module) => {
      module.sessions.forEach((sessionEntry) => {
        sessionEntry.blocks?.forEach((block) => {
          block.resources?.forEach((resource) => {
            list.push({
              id: resource.id,
              title: resource.title,
              description: resource.description ?? null,
              resourceType: resource.resource_type,
              url: resource.url ?? null,
              storagePath: resource.storage_path ?? null,
              session: sessionEntry.session,
              chapter: sessionEntry.chapter,
              week: module.week,
              blockId: block.id,
            });
          });
        });
      });
    });

    // Sort newest first by week/session sequence for consistent display
    list.sort((a, b) => {
      if (a.week.week_number !== b.week.week_number) {
        return b.week.week_number - a.week.week_number;
      }
      if (a.session.sequence_in_week !== b.session.sequence_in_week) {
        return b.session.sequence_in_week - a.session.sequence_in_week;
      }
      return a.title.localeCompare(b.title);
    });

    return list;
  }, [weeklyModules]);

  const hasResources = resources.length > 0;

  const value = useMemo<CourseContextValue>(() => ({
    courseId,
    offeringId,
    setCourse,
    setOffering: updateOffering,
    reset,
    hydrated,
    offering,
    offeringLoading,
    refreshOffering,
    offeringError,
    schedule,
    scheduleLoading,
    scheduleError,
    refreshSchedule,
    windowStatus,
    hasWeeks,
    weeklyModules,
    currentWindowOpen,
    sessionMap,
    currentWeek,
    windowStatusSummary,
    windowStatusRange,
    resources,
    hasResources,
  }), [courseId, currentWeek, currentWindowOpen, hasResources, hasWeeks, offering, offeringError, offeringId, offeringLoading, refreshOffering, refreshSchedule, resources, reset, schedule, scheduleError, scheduleLoading, sessionMap, setCourse, updateOffering, windowStatus, windowStatusRange, windowStatusSummary, weeklyModules, hydrated]);

  return <CourseContext.Provider value={value}>{children}</CourseContext.Provider>;
}

export function useCourseContext(): CourseContextValue {
  const context = useContext(CourseContext);
  if (!context) {
    throw new Error('useCourseContext must be used within a CourseProvider');
  }
  return context;
}
