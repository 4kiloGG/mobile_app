import type { CourseRun } from '@/schemas/course-runs';

/** How a course run is named to staff, e.g. "2019 E.C. · Batch 2017". */
export function runLabel(run: Pick<CourseRun, 'ec_year' | 'batch_year'>): string {
  return `${run.ec_year} E.C. · ${run.batch_year != null ? `Batch ${run.batch_year}` : 'All Batches'}`;
}
