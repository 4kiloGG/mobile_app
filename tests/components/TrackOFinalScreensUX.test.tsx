import React from 'react';
import { render, waitFor } from '@testing-library/react-native';

import CandidateSelectionScreen from '@/app/(main)/(admin)/candidate-selection';
import BlogListScreen from '@/app/(main)/community/blog/index';
import ForumListScreen from '@/app/(main)/community/forum/index';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { getLeaderCandidates, listAllStudents } from '@/services/families';

let mockBlogState: any;
let mockForumState: any;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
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
  useAuth: () => ({ token: 'tok', isAdmin: true, isAuthenticated: true, isGraduated: false }),
}));

jest.mock('@/components/primitives/Toast', () => ({
  useToast: () => ({ show: jest.fn() }),
}));

jest.mock('@/services/families', () => ({
  listAllStudents: jest.fn(),
  getLeaderCandidates: jest.fn(),
  saveLeaderCandidates: jest.fn(),
}));

jest.mock('@/components/composite/family/CandidateSelectionList', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/hooks/useContentLists', () => ({
  useBlogPosts: () => mockBlogState,
  useForumPosts: () => mockForumState,
}));

function wrap(node: React.ReactElement) {
  return render(<ThemeProvider>{node}</ThemeProvider>);
}

describe('Track O final screens UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockBlogState = {
      items: [],
      loading: false,
      error: null,
      isEmpty: true,
      hasMore: false,
      refreshing: false,
      loadingMore: false,
      refresh: jest.fn(),
      loadMore: jest.fn(),
    };
    mockForumState = { ...mockBlogState };
  });

  it('CandidateSelectionScreen fetches once on mount and exposes role & year tabs', async () => {
    jest.mocked(listAllStudents).mockResolvedValueOnce([]);
    jest.mocked(getLeaderCandidates).mockResolvedValueOnce({
      mothers: [],
      fathers: [],
      apostles: [],
    });

    const view = wrap(<CandidateSelectionScreen />);
    await waitFor(() => expect(listAllStudents).toHaveBeenCalledTimes(1));
    expect(getLeaderCandidates).toHaveBeenCalledTimes(1);
    expect(view.getByText('Leader Candidates')).toBeTruthy();
    expect(view.getAllByRole('tab').length).toBeGreaterThanOrEqual(7);
  });

  it('BlogListScreen renders header, skeleton while loading, and EmptyState when empty', () => {
    mockBlogState = { ...mockBlogState, loading: true, isEmpty: false };
    const loadingView = wrap(<BlogListScreen />);
    expect(loadingView.getByText('Blog')).toBeTruthy();
    expect(loadingView.getByLabelText('Loading')).toBeTruthy();
    loadingView.unmount();

    mockBlogState = { ...mockBlogState, loading: false, isEmpty: true };
    const emptyView = wrap(<BlogListScreen />);
    expect(emptyView.getByText('No posts yet')).toBeTruthy();
  });

  it('ForumListScreen renders header, skeleton while loading, and EmptyState when empty', () => {
    mockForumState = { ...mockForumState, loading: true, isEmpty: false };
    const loadingView = wrap(<ForumListScreen />);
    expect(loadingView.getByText('Forum')).toBeTruthy();
    expect(loadingView.getByLabelText('Loading')).toBeTruthy();
    loadingView.unmount();

    mockForumState = { ...mockForumState, loading: false, isEmpty: true };
    const emptyView = wrap(<ForumListScreen />);
    expect(emptyView.getByText('No discussions yet')).toBeTruthy();
  });
});
