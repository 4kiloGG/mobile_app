import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'course:lastOfferingByCourse';

interface CourseContextValue {
  courseId: string | null;
  offeringId: string | null;
  setCourse: (courseId: string | null, offeringId?: string | null) => void;
  setOffering: (offeringId: string | null) => void;
  reset: () => void;
  hydrated: boolean;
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

  const value = useMemo<CourseContextValue>(() => ({
    courseId,
    offeringId,
    setCourse,
    setOffering: updateOffering,
    reset,
    hydrated,
  }), [courseId, offeringId, hydrated, reset, setCourse, updateOffering]);

  return <CourseContext.Provider value={value}>{children}</CourseContext.Provider>;
}

export function useCourseContext(): CourseContextValue {
  const context = useContext(CourseContext);
  if (!context) {
    throw new Error('useCourseContext must be used within a CourseProvider');
  }
  return context;
}
