import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import AcademicEditScreen from '@/app/(main)/more/resources/academic/[id]/edit';
import AcademicDetailIndex from '@/app/(main)/more/resources/academic/[id]/index';
import SongsNewScreen from '@/app/(main)/more/resources/songs/new';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { useResource } from '@/hooks/useResource';
import { getResource } from '@/services/resources';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn(), replace: jest.fn() }),
  useLocalSearchParams: () => ({ id: 'res-1' }),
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

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(),
}));

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'tok', isAdmin: true }),
}));

jest.mock('@/components/primitives/Toast', () => ({
  useToast: () => ({ show: jest.fn() }),
}));

jest.mock('@/hooks/useConfirmDelete', () => ({
  useConfirmDelete: () => ({ confirmDelete: jest.fn(), deleting: false }),
}));

jest.mock('@/hooks/useResource', () => ({
  useResource: jest.fn(),
}));

jest.mock('@/services/resources', () => ({
  createResource: jest.fn(),
  getResource: jest.fn(),
  updateResource: jest.fn(),
  deleteResource: jest.fn(),
  uploadResourceAsset: jest.fn(),
  getSignedDownloadUrl: jest.fn(),
}));

function wrap(node: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>{node}</ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('Track N resource library CRUD UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('AcademicDetailIndex shows skeleton while loading and themed asset row when loaded', () => {
    jest.mocked(useResource).mockReturnValueOnce({
      data: undefined,
      error: null,
      isLoading: true,
      isFetching: true,
      refetch: jest.fn(),
    } as any);
    const loadingView = wrap(<AcademicDetailIndex />);
    expect(loadingView.getByLabelText('Loading')).toBeTruthy();
    loadingView.unmount();

    jest.mocked(useResource).mockReturnValueOnce({
      data: {
        id: 'res-1',
        title: 'Calculus Notes',
        author: 'AAU',
        year: 2019,
        assets: [{ id: 'a1', kind: 'pdf', mime: 'application/pdf' }],
      },
      error: null,
      isLoading: false,
      isFetching: false,
      refetch: jest.fn(),
    } as any);
    const view = wrap(<AcademicDetailIndex />);
    expect(view.getAllByText('Calculus Notes').length).toBeGreaterThanOrEqual(1);
    expect(view.getByLabelText('Open PDF document')).toBeTruthy();
  });

  it('AcademicEditScreen shows LoadError retry instead of swallowing errors', async () => {
    jest.mocked(getResource).mockRejectedValueOnce(new Error('Load failed'));
    const view = wrap(<AcademicEditScreen />);
    await waitFor(() => expect(view.getByText('Load failed')).toBeTruthy());

    jest.mocked(getResource).mockResolvedValueOnce({
      id: 'res-1',
      title: 'Linear Algebra',
      author: 'AAU',
      year: 2018,
      description: 'Handout',
    } as any);
    fireEvent.press(view.getByText('Try again'));
    await waitFor(() => expect(view.getByDisplayValue('Linear Algebra')).toBeTruthy());
    expect(view.getByText('Upload file')).toBeTruthy();
    expect(view.getByText('Delete')).toBeTruthy();
  });

  it('SongsNewScreen renders ProfessionalHeader and accessible inputs', () => {
    const view = wrap(<SongsNewScreen />);
    expect(view.getByText('New Orthodox Chant')).toBeTruthy();
    expect(view.getByLabelText('Chant title')).toBeTruthy();
    expect(view.getByLabelText('Media URL')).toBeTruthy();
    expect(view.getByLabelText('Lyrics')).toBeTruthy();
  });
});
