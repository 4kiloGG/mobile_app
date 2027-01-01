import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import AnnouncementsScreen from '@/app/(main)/announcements/index';
import CommunityScreen from '@/app/(main)/community/index';
import NotificationsScreen from '@/app/(main)/notifications';
import ResourcesScreen from '@/app/(main)/more/resources/index';
import { ThemeProvider } from '@/contexts/ThemeContext';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockMarkAllAsRead = jest.fn(() => Promise.resolve());
const mockRefresh = jest.fn(() => Promise.resolve());
const mockLoadMore = jest.fn(() => Promise.resolve());

let mockAnnouncementsState: any;
let mockBlogState: any;
let mockForumState: any;
let mockNotificationsState: any;
let mockAuthState: any;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: any) => children,
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

jest.mock('@/hooks/useContentLists', () => ({
  useAnnouncements: () => mockAnnouncementsState,
  useBlogPosts: () => mockBlogState,
  useForumPosts: () => mockForumState,
}));

jest.mock('@/contexts/NotificationContext', () => ({
  useNotifications: () => mockNotificationsState,
}));

jest.mock('@/components/cards/EnhancedAnnouncementCard', () => {
  const { Pressable, Text } = require('react-native');
  return {
    __esModule: true,
    default: ({ title, onPress, featured }: any) => (
      <Pressable onPress={onPress}>
        <Text>{featured ? `HERO: ${title}` : title}</Text>
      </Pressable>
    ),
  };
});

jest.mock('@/components/composite/blog/BlogPostCard', () => {
  const { Pressable, Text } = require('react-native');
  return {
    BlogPostCard: ({ post, onPress }: any) => (
      <Pressable onPress={onPress}>
        <Text>{post.title}</Text>
      </Pressable>
    ),
  };
});

jest.mock('@/components/composite/forum/ForumPostCard', () => {
  const { Pressable, Text } = require('react-native');
  return {
    ForumPostCard: ({ post, onPress }: any) => (
      <Pressable onPress={onPress}>
        <Text>{post.title}</Text>
      </Pressable>
    ),
  };
});

jest.mock('@/components/composite/NotificationList', () => {
  const { Text } = require('react-native');
  return {
    NotificationList: ({ showHeader }: { showHeader: boolean }) => (
      <Text>{`notification-list showHeader=${String(showHeader)}`}</Text>
    ),
  };
});

jest.mock('@/components/primitives/AnimatedFloatingButton', () => ({
  __esModule: true,
  default: () => null,
}));

function wrap(node: React.ReactElement) {
  return render(<ThemeProvider>{node}</ThemeProvider>);
}

const makePaged = (overrides: Record<string, any> = {}) => ({
  items: [],
  loading: false,
  refreshing: false,
  loadingMore: false,
  error: null,
  hasMore: false,
  isEmpty: false,
  refresh: mockRefresh,
  loadMore: mockLoadMore,
  ...overrides,
});

describe('Track E feeds, community, notifications & library UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthState = {
      isAdmin: true,
      user: { id: 'u1', role: 'student' },
      isAuthenticated: true,
      isAdmin: false,
    };
    mockAnnouncementsState = makePaged({
      items: [
        { id: 'a1', title: 'Semester Kickoff', created_at: '2026-12-01T00:00:00Z', tags: ['campus'] },
        { id: 'a2', title: 'Bible Study Schedule', created_at: '2026-12-02T00:00:00Z', tags: ['study'] },
      ],
    });
    mockBlogState = makePaged({
      items: [
        {
          id: 'b1',
          slug: 'faith-and-study',
          title: 'Faith and Study',
          summary: 'Balancing exams and prayer',
          body_markdown: 'Body',
          tags: ['exams'],
          created_at: '2026-12-01T00:00:00Z',
        },
      ],
    });
    mockForumState = makePaged({
      items: [
        {
          id: 'f1',
          title: 'Q&A on Fasting',
          body_markdown: 'Practical advice for students',
          category: 'general',
          tags: ['fasting'],
          created_at: '2026-12-01T00:00:00Z',
        },
      ],
    });
    mockNotificationsState = {
      unreadCount: 3,
      markAllAsRead: mockMarkAllAsRead,
    };
  });

  it('AnnouncementsScreen filters by search, shows empty/clear action, and shows skeleton while loading', () => {
    const view = wrap(<AnnouncementsScreen />);
    expect(view.getByText('Announcements')).toBeTruthy();
    expect(view.getByText('HERO: Semester Kickoff')).toBeTruthy();
    expect(view.getByText('Bible Study Schedule')).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Search announcements'), 'bible');
    expect(view.queryByText('HERO: Semester Kickoff')).toBeNull();
    expect(view.getByText('Bible Study Schedule')).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Search announcements'), 'nonexistent');
    expect(view.getByText('No matching announcements')).toBeTruthy();

    fireEvent.press(view.getByText('Clear search'));
    expect(view.getByText('HERO: Semester Kickoff')).toBeTruthy();

    view.unmount();

    mockAnnouncementsState = makePaged({ loading: true, items: [] });
    const loadingView = wrap(<AnnouncementsScreen />);
    expect(loadingView.getByLabelText('Loading')).toBeTruthy();
  });

  it('CommunityScreen switches tabs, filters via SearchBar, updates FAB label, and shows skeleton while loading', () => {
    const view = wrap(<CommunityScreen />);
    expect(view.getByText('Community')).toBeTruthy();
    expect(view.getByText('Faith and Study')).toBeTruthy();
    expect(view.getByLabelText('Write blog post')).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Search community posts'), 'missing');
    expect(view.getByText('No matching posts')).toBeTruthy();
    fireEvent.press(view.getByText('Clear search'));
    expect(view.getByText('Faith and Study')).toBeTruthy();

    fireEvent.press(view.getByText('Forum'));
    expect(view.getByText('Q&A on Fasting')).toBeTruthy();
    expect(view.getByLabelText('Start forum discussion')).toBeTruthy();

    view.unmount();

    // Only an admin can publish a blog post, so a student gets no button for it.
    mockAuthState.isAdmin = false;
    const student = wrap(<CommunityScreen />);
    expect(student.queryByLabelText('Write blog post')).toBeNull();
    fireEvent.press(student.getByText('Forum'));
    expect(student.getByLabelText('Start forum discussion')).toBeTruthy();
    student.unmount();

    mockBlogState = makePaged({ loading: true, items: [] });
    const loadingView = wrap(<CommunityScreen />);
    expect(loadingView.getByLabelText('Loading')).toBeTruthy();
  });

  it('NotificationsScreen shows unread count, triggers markAllAsRead, and disables duplicate inner header', () => {
    const view = wrap(<NotificationsScreen />);
    expect(view.getByText('Notifications')).toBeTruthy();
    expect(view.getByText('3 unread')).toBeTruthy();
    expect(view.getByText('notification-list showHeader=false')).toBeTruthy();

    fireEvent.press(view.getByLabelText('Mark all notifications as read'));
    expect(mockMarkAllAsRead).toHaveBeenCalledTimes(1);
  });

  it('ResourcesScreen renders 3 accessible library category rows and routes cleanly', () => {
    const view = wrap(<ResourcesScreen />);
    expect(view.getByText('Resource Library')).toBeTruthy();

    fireEvent.press(view.getByLabelText(/Academic Files/));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(main)/more/resources/academic' });

    fireEvent.press(view.getByLabelText(/Religious Files/));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(main)/more/resources/spiritual' });

    fireEvent.press(view.getByLabelText(/Orthodox Chants/));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(main)/more/resources/songs' });
  });
});
