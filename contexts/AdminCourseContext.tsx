import React, { createContext, useContext, useMemo, useState } from 'react';

interface AdminCourseState {
  courseId: string;
  offeringId: string | null;
  setOfferingId: (id: string | null) => void;
  weekId: string | null;
  setWeekId: (id: string | null) => void;
}

const Ctx = createContext<AdminCourseState | null>(null);

export function AdminCourseProvider({ courseId, children }: { courseId: string; children: React.ReactNode }) {
  const [offeringId, setOfferingId] = useState<string | null>(null);
  const [weekId, setWeekId] = useState<string | null>(null);

  const value = useMemo<AdminCourseState>(() => ({ courseId, offeringId, setOfferingId, weekId, setWeekId }), [courseId, offeringId, weekId]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdminCourse() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAdminCourse must be used within AdminCourseProvider');
  return ctx;
}
