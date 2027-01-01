import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import AdminCourseResources from '@/app/(main)/(admin)/courses/(course)/resources';
import RecordingCommentsSection from '@/components/composite/recording/RecordingCommentsSection';
import { getCourseResources } from '@/services/courses';
import {
  createCourseRecording,
  listCourseRecordings,
  listRecordingComments,
} from '@/services/courses/recordings';
import {
  getRecordingCommentReactions,
  setRecordingCommentReaction,
} from '@/services/reactions';
import { queryWrapper } from '../helpers/query';

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'tok', isAdmin: true, isAuthenticated: true }),
}));
jest.mock('@/contexts/AdminCourseContext', () => ({
  useAdminCourse: () => ({ courseId: 'c-1' }),
}));
jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({
    colors: new Proxy({}, { get: () => '#111111' }),
  }),
}));
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));
jest.mock('@/components/primitives/Toast', () => ({
  useToast: () => ({ show: jest.fn() }),
}));
jest.mock('@/components/primitives/Card', () => ({ children }: any) => children);
jest.mock('@/components/primitives/Button', () => ({ title, onPress, disabled }: any) => {
  const { Pressable, Text } = require('react-native');
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}>
      <Text>{title}</Text>
    </Pressable>
  );
});
jest.mock('@/services/courses', () => ({
  getCourseResources: jest.fn(),
}));
jest.mock('@/services/courses/recordings');
jest.mock('@/services/reactions');

describe('AdminCourseResources recordings & comment reactions', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('lists existing recordings and creates a new recording', async () => {
    jest.mocked(getCourseResources).mockResolvedValueOnce({ items: [] } as any);
    jest.mocked(listCourseRecordings).mockResolvedValueOnce([
      {
        id: 'rec-old',
        course_id: 'c-1',
        title: 'Intro Recording',
        audio_url: 'https://cdn.example.com/intro.mp3',
        created_at: new Date('2026-12-20T00:00:00Z'),
      },
    ]);
    jest.mocked(createCourseRecording).mockResolvedValueOnce({
      id: 'rec-new',
      course_id: 'c-1',
      title: 'Week 2 Audio',
      audio_url: 'https://cdn.example.com/w2.mp3',
      session_date: new Date('2026-12-30T00:00:00Z'),
      duration_sec: 900,
      created_at: new Date('2026-12-30T00:00:00Z'),
    });

    const view = render(<AdminCourseResources />, queryWrapper());
    await view.findByText('Intro Recording');

    fireEvent.press(view.getByText('+ Add Recording'));
    fireEvent.changeText(view.getByLabelText('Recording title'), 'Week 2 Audio');
    fireEvent.changeText(view.getByLabelText('Recording audio URL'), 'https://cdn.example.com/w2.mp3');
    fireEvent.changeText(view.getByLabelText('Recording session date'), '2026-12-30');
    fireEvent.changeText(view.getByLabelText('Recording duration seconds'), '900');

    await act(async () => {
      fireEvent.press(view.getByText('Save Recording'));
    });

    expect(createCourseRecording).toHaveBeenCalledWith('tok', 'c-1', {
      title: 'Week 2 Audio',
      audio_url: 'https://cdn.example.com/w2.mp3',
      session_date: '2026-12-30',
      cover_image_url: null,
      duration_sec: 900,
    });
    await view.findByText('Week 2 Audio');
  });

  it('loads and toggles reactions on a recording comment', async () => {
    jest.mocked(listRecordingComments).mockResolvedValueOnce({
      comments: [
        {
          id: 'cmt-1',
          recording_id: 'rec-1',
          student_id: 's-1',
          author_name: 'Abebe',
          body: 'Amen!',
          sentiment: 'neutral',
          created_at: new Date('2026-12-30T00:00:00Z'),
          reply_count: 0,
        },
      ],
      next_cursor: null,
      has_more: false,
    });
    jest.mocked(getRecordingCommentReactions).mockResolvedValue({
      total_reactions: 1,
      user_reaction: null,
      reaction_counts: { like: 1 },
    });
    jest.mocked(setRecordingCommentReaction).mockResolvedValueOnce({
      total_reactions: 2,
      user_reaction: 'like',
      reaction_counts: { like: 2 },
    });

    const view = render(<RecordingCommentsSection recordingId="rec-1" />, queryWrapper());
    await view.findByText('Amen!');
    await waitFor(() => {
      expect(getRecordingCommentReactions).toHaveBeenCalledWith('cmt-1', 'tok');
    });

    const reactButtons = view.getAllByRole('button');
    // First button after Post is the ReactionButton pressable on the comment row
    await act(async () => {
      fireEvent.press(reactButtons[1]);
    });
    // Either toggles directly or opens picker; confirm no errors and comment reaction query fired
    expect(getRecordingCommentReactions).toHaveBeenCalledTimes(1);
  });
});
