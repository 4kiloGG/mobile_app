import { createCourseRecording } from '@/services/courses/recordings';
import {
  getRecordingCommentReactions,
  removeRecordingCommentReaction,
  setRecordingCommentReaction,
} from '@/services/reactions';

jest.mock('@/services/api/client', () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiDelete: jest.fn(),
  apiRequest: jest.fn(),
}));

const { apiGet, apiPost, apiDelete, apiRequest } = jest.requireMock('@/services/api/client');

describe('recording creation and comment reactions services', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('posts a new course recording and parses the response', async () => {
    apiPost.mockResolvedValueOnce({
      recording: {
        id: 'rec-1',
        course_id: 'c-1',
        title: 'Lecture 1',
        audio_url: 'https://cdn.example.com/l1.mp3',
        session_date: '2026-12-30',
        cover_image_url: null,
        duration_sec: 1200,
        created_at: '2026-12-30T10:00:00Z',
      },
    });

    const rec = await createCourseRecording('tok', 'c-1', {
      title: 'Lecture 1',
      audio_url: 'https://cdn.example.com/l1.mp3',
      session_date: '2026-12-30',
      duration_sec: 1200,
    });

    expect(apiPost).toHaveBeenCalledWith(
      '/courses/c-1/recordings',
      {
        title: 'Lecture 1',
        audio_url: 'https://cdn.example.com/l1.mp3',
        session_date: '2026-12-30',
        duration_sec: 1200,
      },
      'tok'
    );
    expect(rec.id).toBe('rec-1');
  });

  it('gets, sets, and removes recording comment reactions', async () => {
    apiGet.mockResolvedValueOnce({ counts: { like: 2 }, my_reaction: 'like' });
    const summary = await getRecordingCommentReactions('cmt-1', 'tok');
    expect(apiGet).toHaveBeenCalledWith('/courses/recordings/comments/cmt-1/reactions', 'tok');
    expect(summary).toEqual({
      reaction_counts: { like: 2 },
      user_reaction: 'like',
      total_reactions: 2,
    });

    apiRequest.mockResolvedValueOnce({ counts: { love: 1 }, my_reaction: 'love' });
    const setRes = await setRecordingCommentReaction('cmt-1', 'love', 'tok');
    expect(apiRequest).toHaveBeenCalledWith('/courses/recordings/comments/cmt-1/reactions', {
      method: 'PUT',
      body: JSON.stringify({ reaction: 'love' }),
      token: 'tok',
    });
    expect(setRes).toEqual({
      reaction_counts: { love: 1 },
      user_reaction: 'love',
      total_reactions: 1,
    });

    apiDelete.mockResolvedValueOnce({ counts: {}, my_reaction: null });
    const delRes = await removeRecordingCommentReaction('cmt-1', 'tok');
    expect(apiDelete).toHaveBeenCalledWith('/courses/recordings/comments/cmt-1/reactions', 'tok');
    expect(delRes).toEqual({
      reaction_counts: {},
      user_reaction: null,
      total_reactions: 0,
    });
  });
});
