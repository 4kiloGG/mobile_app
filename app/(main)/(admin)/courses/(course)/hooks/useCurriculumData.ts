import { useCallback, useEffect, useMemo, useState } from 'react';
import { getCourseOfferings, getOfferingSchedule, type CourseOfferingDetail, type CourseWeekQuizSummary } from '@/services/courses';

export type WeekSummary = { id: string; week_number: number; title?: string | null; is_published?: boolean };
export type ChapterSummary = { id: string; title: string };
export type SessionSummary = { id: string; title: string; sequence_in_week: number; summary?: string | null };
export type BlockSummary = {
  id: string;
  block_type: string;
  heading?: string | null;
  sequence: number;
  resources?: Array<{
    id: string;
    title: string;
    resource_type: string;
    url?: string | null;
    storage_path?: string | null;
    description?: string | null;
    metadata?: Record<string, any>;
  }>;
};

export interface UseCurriculumDataResult {
  offerings: CourseOfferingDetail[];
  offeringsLoading: boolean;
  offeringId: string | null;
  setOfferingId: (id: string | null) => void;
  weeks: WeekSummary[];
  chapters: ChapterSummary[];
  weekSessions: Record<string, SessionSummary[]>;
  blocksBySession: Record<string, BlockSummary[]>;
  quizSummaries: Record<string, CourseWeekQuizSummary | null>;
  selectedWeekId: string | null;
  setSelectedWeekId: (id: string | null) => void;
  scheduleLoading: boolean;
  refreshSchedule: (overrideOfferingId?: string | null) => Promise<void>;
}

function deriveScheduleMaps(resp: any) {
  const uniqueChapters = new Map<string, string>();
  const weekSessions: Record<string, SessionSummary[]> = {};
  const blocksBySession: Record<string, BlockSummary[]> = {};
  const quizSummaries: Record<string, CourseWeekQuizSummary | null> = {};

  (resp.weeks || []).forEach((entry: any) => {
    const sessionList: SessionSummary[] = [];
    (entry.sessions || []).forEach((s: any) => {
      uniqueChapters.set(s.chapter.id, s.chapter.title);
      const title = s.session.session_title || s.chapter.title || `Session ${s.session.sequence_in_week}`;
      const summary = s.session.session_overview || s.chapter.description || s.chapter.title || null;
      sessionList.push({ id: s.session.id, title, sequence_in_week: s.session.sequence_in_week, summary });

      blocksBySession[s.session.id] = (s.blocks || [])
        .map((b: any) => ({
          id: b.id,
          block_type: b.block_type,
          heading: b.heading,
          sequence: b.sequence,
          resources: (b.resources || []).map((r: any) => ({
            id: r.id,
            title: r.title,
            resource_type: r.resource_type,
            url: (r as any).url ?? null,
            storage_path: (r as any).storage_path ?? null,
            description: r.description ?? null,
            metadata: r.metadata ?? {},
          })),
        }))
        .sort((a: BlockSummary, b: BlockSummary) => a.sequence - b.sequence);
    });
    weekSessions[entry.week.id] = sessionList.sort((a, b) => a.sequence_in_week - b.sequence_in_week);
    quizSummaries[entry.week.id] = (entry.quiz_summary as CourseWeekQuizSummary | null) ?? null;
  });

  const chapters = Array.from(uniqueChapters.entries()).map(([id, title]) => ({ id, title }));
  return { chapters, weekSessions, blocksBySession, quizSummaries };
}

export function useCurriculumData(token: string | null, courseId: string | null): UseCurriculumDataResult {
  const [offerings, setOfferings] = useState<CourseOfferingDetail[]>([]);
  const [offeringsLoading, setOfferingsLoading] = useState(false);
  const [offeringId, setOfferingId] = useState<string | null>(null);
  const [weeks, setWeeks] = useState<WeekSummary[]>([]);
  const [chapters, setChapters] = useState<ChapterSummary[]>([]);
  const [weekSessions, setWeekSessions] = useState<Record<string, SessionSummary[]>>({});
  const [blocksBySession, setBlocksBySession] = useState<Record<string, BlockSummary[]>>({});
  const [quizSummaries, setQuizSummaries] = useState<Record<string, CourseWeekQuizSummary | null>>({});
  const [selectedWeekId, setSelectedWeekId] = useState<string | null>(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);

  const refreshSchedule = useCallback(
    async (overrideOfferingId?: string | null) => {
      if (!token) return;
      const targetOfferingId = overrideOfferingId ?? offeringId;
      if (!targetOfferingId) return;
      const resp = await getOfferingSchedule(targetOfferingId, token);
      const wk = (resp.weeks || []).map((w: any) => ({
        id: w.week.id,
        week_number: w.week.week_number,
        title: w.week.title || null,
        is_published: !!w.week.is_published,
      }));
      setWeeks(wk);
      const currentWeekStillValid = selectedWeekId && wk.some((w: any) => w.id === selectedWeekId);
      if (!currentWeekStillValid) {
        setSelectedWeekId(wk[0]?.id ?? null);
      }
      const {
        chapters: derivedChapters,
        weekSessions: derivedSessions,
        blocksBySession: derivedBlocks,
        quizSummaries: derivedQuizSummaries,
      } = deriveScheduleMaps(resp);
      setChapters(derivedChapters);
      setWeekSessions(derivedSessions);
      setBlocksBySession(derivedBlocks);
      setQuizSummaries(derivedQuizSummaries);
    },
    [token, offeringId, selectedWeekId],
  );

  useEffect(() => {
    if (!token || !courseId) return;
    setOfferingsLoading(true);
    (async () => {
      try {
        const list = await getCourseOfferings(courseId, token);
        setOfferings(list || []);
        if (list?.length) {
          setOfferingId((prev) => prev ?? list[0].id);
        }
      } finally {
        setOfferingsLoading(false);
      }
    })();
  }, [token, courseId]);

  useEffect(() => {
    if (!token || !offeringId) return;
    let cancelled = false;
    (async () => {
      setScheduleLoading(true);
      try {
        await refreshSchedule(offeringId);
      } finally {
        if (!cancelled) setScheduleLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, offeringId, refreshSchedule]);

  return useMemo(
    () => ({
      offerings,
      offeringsLoading,
      offeringId,
      setOfferingId,
      weeks,
      chapters,
      weekSessions,
      blocksBySession,
  quizSummaries,
      selectedWeekId,
      setSelectedWeekId,
      scheduleLoading,
      refreshSchedule,
    }),
    [
      offerings,
      offeringsLoading,
      offeringId,
      weeks,
      chapters,
      weekSessions,
      blocksBySession,
  quizSummaries,
      selectedWeekId,
      scheduleLoading,
      refreshSchedule,
    ],
  );
}
