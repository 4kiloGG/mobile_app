import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import AdminEventTypesScreen from '@/app/(main)/(admin)/event-types';
import AdminLeaveRequests from '@/app/(main)/(admin)/leave-requests/index';
import AdminRepeatRequestsScreen from '@/app/(main)/(admin)/repeat-requests';
import AdminSemestersScreen from '@/app/(main)/(admin)/semesters';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { listEventTypes } from '@/services/events/events';
import { listLeaveRequests } from '@/services/families';
import { listAdminRepeatRequests } from '@/services/repeat-requests';
import { listSemesters } from '@/services/semesters';

const mockBack = jest.fn();
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, push: mockPush }),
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
  useAuth: () => ({ token: 'admin-tok', isAdmin: true }),
}));

jest.mock('@/services/repeat-requests', () => ({
  listAdminRepeatRequests: jest.fn(),
  decideRepeatRequest: jest.fn(),
}));

jest.mock('@/services/events/events', () => ({
  listEventTypes: jest.fn(),
}));

jest.mock('@/services/events/eventsAdmin', () => ({
  createEventType: jest.fn(),
  updateEventType: jest.fn(),
}));

jest.mock('@/services/families', () => ({
  listLeaveRequests: jest.fn(),
  adminDecideLeaveRequest: jest.fn(),
}));

jest.mock('@/services/semesters', () => ({
  listSemesters: jest.fn(),
  upsertSemester: jest.fn(),
  autoCompleteExpiredRuns: jest.fn(),
}));

function wrap(node: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>{node}</ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('Track H admin operational screens UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('AdminRepeatRequestsScreen shows header, accessible filter tabs, skeleton, and EmptyState', async () => {
    let resolveList: (v: any) => void;
    jest.mocked(listAdminRepeatRequests).mockImplementationOnce(
      () => new Promise(res => { resolveList = res; }),
    );

    const view = wrap(<AdminRepeatRequestsScreen />);
    expect(view.getByText('Repeat Requests')).toBeTruthy();
    expect(view.getAllByRole('tab')).toHaveLength(4);
    expect(view.getByLabelText('Loading')).toBeTruthy();

    resolveList!([]);
    await waitFor(() => expect(view.getByText('No repeat requests')).toBeTruthy());
  });

  it('AdminEventTypesScreen shows StatusBadge for Active/Inactive and EmptyState when empty', async () => {
    jest.mocked(listEventTypes).mockResolvedValueOnce([
      { id: 'et-1', name: 'Bible Study', active: true, sort_order: 1 },
      { id: 'et-2', name: 'Retreat', active: false, sort_order: 2 },
    ] as any);

    const view = wrap(<AdminEventTypesScreen />);
    await waitFor(() => expect(view.getByText('Bible Study')).toBeTruthy());
    expect(view.getByText('Active')).toBeTruthy();
    expect(view.getByText('Inactive')).toBeTruthy();
    view.unmount();

    jest.mocked(listEventTypes).mockResolvedValueOnce([]);
    const emptyView = wrap(<AdminEventTypesScreen />);
    await waitFor(() => expect(emptyView.getByText('No event types')).toBeTruthy());
  });

  it('AdminLeaveRequests shows skeleton, LoadError retry, and EmptyState', async () => {
    let rejectReq: (e: any) => void;
    jest.mocked(listLeaveRequests).mockImplementationOnce(
      () => new Promise((_, rej) => { rejectReq = rej; }),
    );

    const view = wrap(<AdminLeaveRequests />);
    expect(view.getByText('Leave Requests')).toBeTruthy();
    expect(view.getByLabelText('Loading')).toBeTruthy();

    rejectReq!(new Error('Server unavailable'));
    await waitFor(() => expect(view.getByText('Server unavailable')).toBeTruthy());

    jest.mocked(listLeaveRequests).mockResolvedValueOnce({ items: [] } as any);
    fireEvent.press(view.getByText('Try again'));
    await waitFor(() => expect(view.getByText('No leave requests')).toBeTruthy());
  });

  it('AdminSemestersScreen shows header and skeleton while loading', async () => {
    let resolveSem: (v: any) => void;
    jest.mocked(listSemesters).mockImplementationOnce(
      () => new Promise(res => { resolveSem = res; }),
    );

    const view = wrap(<AdminSemestersScreen />);
    expect(view.getByText('Semesters')).toBeTruthy();
    expect(view.getByLabelText('Loading')).toBeTruthy();

    resolveSem!([]);
    await waitFor(() => expect(view.getByText('Semester 1')).toBeTruthy());
    expect(view.getByText('Semester 2')).toBeTruthy();
  });
});
