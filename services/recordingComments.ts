import { apiGet, apiPost } from './api/client';

export interface RecordingComment {
  id: string;
  recording_id: string;
  student_id: string;
  parent_comment_id?: string | null;
  body: string;
  sentiment?: string;
  created_at: string;
  replies?: RecordingComment[];
}

export interface RecordingCommentListResponse { items: RecordingComment[] }

export async function listRecordingComments(recordingId: string, token?: string): Promise<RecordingComment[]> {
  const res = await apiGet<RecordingCommentListResponse>(`/recording-comments?recording_id=${recordingId}`, token);
  return res?.items || [];
}

export async function createRecordingComment(recordingId: string, body: string, parentId?: string | null, token?: string): Promise<RecordingComment> {
  // Basic client-side guards to avoid 422 round-trips
  const uuidLike = /^[0-9a-fA-F-]{32,36}$/;
  if (!uuidLike.test(recordingId)) {
    throw { code: 'invalid_recording_id', message: 'Invalid recording reference.' };
  }
  const trimmed = body.trim();
  if (!trimmed) {
    throw { code: 'empty_body', message: 'Comment cannot be empty.' };
  }
  const payload: any = { recording_id: recordingId, body };
  if (parentId) payload.parent_comment_id = parentId;
  const res = await apiPost<RecordingComment>(`/recording-comments/`, payload, token);
  return res;
}
