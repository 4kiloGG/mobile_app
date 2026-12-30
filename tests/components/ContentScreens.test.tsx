import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import HomeDashboard from '@/app/(main)/index';
import BlogListScreen from '@/app/(main)/community/blog/index';
import { CommentSystem } from '@/components/composite/CommentSystem';
import { listAnnouncements } from '@/services/announcements/announcements';
import { getMyAttendance } from '@/services/attendance';
import { fetchBlogPosts } from '@/services/blog';
import * as BlogComments from '@/services/blog/comments';
import { listUpcomingEvents } from '@/services/events/events';
import * as ForumComments from '@/services/forum/comments';
import { getMyProfile } from '@/services/profile';
import * as Reactions from '@/services/reactions';
import { queryWrapper } from '../helpers/query';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, back: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'token', user: { id: 'me' }, isAuthenticated: true, isAdmin: false, isGraduated: false }),
}));
jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({ mode: 'light', colors: new Proxy({}, { get: () => '#111111' }) }),
}));
jest.mock('@/components/primitives/Toast', () => ({ useToast: () => ({ show: jest.fn() }) }));
jest.mock('@/components/primitives/MarkdownRenderer', () => {
  const { Text } = require('react-native');
  return { __esModule: true, default: ({ content }: { content: string }) => <Text>{content}</Text> };
});
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('@/services/announcements/announcements');
jest.mock('@/services/attendance');
jest.mock('@/services/blog');
jest.mock('@/services/blog/comments');
jest.mock('@/services/events/events');
jest.mock('@/services/forum/comments');
jest.mock('@/services/profile');
jest.mock('@/services/reactions');

const comment = (id: string, body: string, extra: object = {}) => ({
  id, post_id: 'p1', parent_id: null, depth: 0, author_user_id: 'me', body_markdown: body,
  created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z', reply_count: 0, ...extra,
});
const page = (...comments: ReturnType<typeof comment>[]) => ({ comments, next_cursor: null, has_more: false });

beforeEach(() => jest.resetAllMocks());

describe('CommentSystem', () => {
  it('saves an edited comment and shows the new text', async () => {
    jest.mocked(BlogComments.listBlogComments)
      .mockResolvedValueOnce(page(comment('c1', 'old text')))
      .mockResolvedValue(page(comment('c1', 'new text')));
    const view = render(<CommentSystem postId="p1" type="blog" commentCount={1} />, queryWrapper());
    await view.findByText('old text');

    fireEvent.press(view.getByLabelText('Edit comment'));
    fireEvent.changeText(view.getByPlaceholderText('Edit your comment...'), 'new text');
    await act(async () => { fireEvent.press(view.getByText('Save')); });

    await view.findByText('new text');
    expect(BlogComments.updateBlogComment).toHaveBeenCalledWith('c1', { body_markdown: 'new text' }, 'token');
  });

  it('opens the replies of a comment', async () => {
    jest.mocked(ForumComments.listForumComments).mockImplementation(async (_post, params) => (
      params?.parent_id === 'c1' ? page(comment('r1', 'a reply')) : page(comment('c1', 'root', { reply_count: 1 }))
    ));
    const view = render(<CommentSystem postId="p1" type="forum" commentCount={2} />, queryWrapper());
    fireEvent.press(await view.findByText('View 1 reply'));

    await view.findByText('a reply');
    fireEvent.press(view.getByText('Collapse replies'));
    expect(view.queryByText('a reply')).toBeNull();
  });

  it('asks for reactions on forum comments, never on blog comments', async () => {
    jest.mocked(BlogComments.listBlogComments).mockResolvedValue(page(comment('b1', 'blog comment')));
    jest.mocked(ForumComments.listForumComments).mockResolvedValue(page(comment('f1', 'forum comment')));

    const blog = render(<CommentSystem postId="p1" type="blog" commentCount={1} />, queryWrapper());
    await blog.findByText('blog comment');
    expect(Reactions.getForumCommentReactions).not.toHaveBeenCalled();

    const forum = render(<CommentSystem postId="p1" type="forum" commentCount={1} />, queryWrapper());
    await forum.findByText('forum comment');
    await waitFor(() => expect(Reactions.getForumCommentReactions).toHaveBeenCalledWith('f1', 'token'));
  });
});

describe('blog list', () => {
  it('opens a post by its slug, which is what the API looks up', async () => {
    jest.mocked(fetchBlogPosts).mockResolvedValue({
      items: [{
        id: 'b1', slug: 'first-post', title: 'First', summary: null, body_markdown: 'x', images: [], tags: [],
        author_user_id: 'me', status: 'published', comment_count: 0,
        created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z',
      }],
      next_cursor: null,
    });
    const view = render(<BlogListScreen />, queryWrapper());
    fireEvent.press(await view.findByText('First'));
    expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ params: { slug: 'first-post' } }));
  });
});

describe('home screen', () => {
  it('shows real attendance, and a retry only where a section failed', async () => {
    jest.mocked(listAnnouncements).mockResolvedValue({ items: [{ id: 'a1', title: 'Welcome back', created_at: '2026-12-01T00:00:00Z' }] });
    jest.mocked(listUpcomingEvents).mockRejectedValue({ message: 'Events are down.', status: 500 });
    jest.mocked(getMyProfile).mockResolvedValue({ profile: { user_id: 'me', first_name: 'Sara' }, profile_complete: true });
    jest.mocked(getMyAttendance).mockResolvedValue({
      runs: [{ run_id: 'r1', course_id: 'c1', course_title: 'Bible Study', ec_year: 2019, status: 'active', weeks: [], week_count: 4, present_count: 3 }],
      events: [],
    });
    const view = render(<HomeDashboard />, queryWrapper());

    await view.findByText('75%');
    await view.findByText('Events are down.');
    expect(view.getByText('Welcome back')).toBeTruthy();
    expect(view.getByText('Bible Study')).toBeTruthy();
    expect(view.queryByText('Total Points')).toBeNull();
    expect(view.getAllByText('Try again')).toHaveLength(1);
  });
});
