import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { usePagedList } from '@/hooks/usePagedList';
import type { RecordingComment } from '@/schemas/courses';
import { queryKeys } from '@/services/cache/queryClient';
import {
  createCourseRecording,
  createRecordingComment,
  getRecording,
  listCourseRecordings,
  listRecordingComments,
  type CreateCourseRecordingPayload,
} from '@/services/courses/recordings';

const PAGE_SIZE = 20;

export function useCourseRecordings(courseId: string | null) {
  const { token } = useAuth();
  return useQuery({
    queryKey: queryKeys.courses.recordings(courseId ?? ''),
    queryFn: () => listCourseRecordings(token!, courseId!),
    enabled: Boolean(token && courseId),
  });
}

export function useRecording(recordingId: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: queryKeys.courses.recording(recordingId),
    queryFn: () => getRecording(token!, recordingId),
    enabled: Boolean(token && recordingId),
  });
}

/** A recording's comments, or with `parentId` the replies to one of them. Newest first. */
export function useRecordingComments(
  recordingId: string,
  { parentId, enabled = true }: { parentId?: string; enabled?: boolean } = {},
) {
  const { token } = useAuth();
  return usePagedList<RecordingComment>({
    queryKey: [...queryKeys.courses.recordingComments(recordingId), parentId ?? 'root'],
    enabled: enabled && Boolean(token && recordingId),
    fetchPage: async cursor => {
      const page = await listRecordingComments(token!, recordingId, { cursor, limit: PAGE_SIZE, parentId });
      // The API pages from new to old, but sorts each page from old to new.
      return { items: [...page.comments].reverse(), next_cursor: page.next_cursor };
    },
  });
}

export function useCreateCourseRecording(courseId: string | null) {
  const { token } = useAuth();
  const client = useQueryClient();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: (payload: CreateCourseRecordingPayload) => {
      if (!token) throw new Error('Please sign in again.');
      if (!courseId) throw new Error('Course is required.');
      return createCourseRecording(token, courseId, payload);
    },
    onSuccess: () => {
      if (courseId) {
        return client.invalidateQueries({ queryKey: queryKeys.courses.recordings(courseId) });
      }
      return undefined;
    },
  });
  return { create: mutateAsync, creating: isPending };
}

export function useAddRecordingComment(recordingId: string) {
  const { token } = useAuth();
  const client = useQueryClient();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: (comment: { body: string; parentId?: string }) => {
      if (!token) throw new Error('Please sign in again.');
      return createRecordingComment(token, recordingId, comment);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.courses.recordingComments(recordingId) }),
  });
  return { add: mutateAsync, adding: isPending };
}
