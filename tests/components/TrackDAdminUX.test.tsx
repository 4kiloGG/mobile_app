import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import AdminCoursesListScreen from '@/app/(main)/(admin)/courses/index';
import FamiliesListScreen from '@/app/(main)/(admin)/families/index';
import AdminDashboard from '@/app/(main)/(admin)/index';
import PendingUsersScreen from '@/app/(main)/(admin)/pending-users';
import AdminStudentsScreen from '@/app/(main)/(admin)/students/index';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { useAdminStats } from '@/hooks/useAdminStats';
import { getPendingUsers } from '@/services/admin';
import { apiGet } from '@/services/api/client';
import { adminKeys } from '@/services/cache/keys-admin';
import { createCourse } from '@/services/courses';
import { listApostles, listFamilies, listStudents } from '@/services/families';
import { queryWrapper } from '../helpers/query';

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockFocus: () => void = () => {};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack }),
  useFocusEffect: (effect: () => void) => { mockFocus = effect; },
  Stack: { Screen: () => null },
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
  useAuth: () => ({
    token: 'admin-tok',
    user: { id: 'admin-1', token: 'admin-tok', role: 'admin' },
    isAdmin: true,
  }),
}));
jest.mock('@/components/admin/QuickActions', () => () => null);
jest.mock('@/components/composite/UserApprovalCard', () => ({
  UserApprovalCard: ({ user }: any) => {
    const { Text } = require('react-native');
    return <Text>{`${user.first_name} ${user.last_name}`}</Text>;
  },
}));
jest.mock('@/components/primitives/Select', () => () => null);
jest.mock('@/hooks/useAdminStats');
jest.mock('@/services/admin', () => ({
  getPendingUsers: jest.fn(),
}));
jest.mock('@/services/api/client', () => ({
  apiGet: jest.fn(),
}));
jest.mock('@/services/courses', () => ({
  createCourse: jest.fn(),
}));
jest.mock('@/services/families', () => ({
  listStudents: jest.fn(),
  listFamilies: jest.fn(),
  listApostles: jest.fn(),
}));

const Wrap: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { wrapper: QW } = queryWrapper();
  return (
    <ThemeProvider>
      <QW>{children}</QW>
    </ThemeProvider>
  );
};

describe('Track D admin UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('AdminDashboard shows KPIs, accessible Families tile, and routes on press', () => {
    jest.mocked(useAdminStats).mockReturnValue({
      data: {
        pending_approvals: 4,
        draft_blog_posts: 2,
        events_next_7_days: 3,
        active_students: 120,
        family_leave_requests_waiting: 1,
      },
      isPending: false,
      isRefetching: false,
      isError: false,
      refetch: jest.fn(),
    } as any);

    const view = render(<AdminDashboard />, { wrapper: Wrap });
    expect(view.getByRole('header', { name: 'Admin Dashboard' })).toBeTruthy();
    expect(view.getByText('120')).toBeTruthy();

    fireEvent.press(view.getByLabelText(/Families\. Browse families/));
    expect(mockPush).toHaveBeenCalledWith('/(main)/(admin)/families');
  });

  it('AdminStudentsScreen opens a person and shows their new role on return without loading the list again', async () => {
    jest.mocked(listStudents).mockResolvedValue({
      items: [{ id: 's1', full_name: 'Dawit Bekele', role: 'student', account_status: 'active' }, { id: 's2', full_name: 'Sara Alemu', role: 'admin', account_status: 'disabled' }],
      next_cursor: null,
    } as any);
    const { client, wrapper: QW } = queryWrapper();
    const view = render(<ThemeProvider><QW><AdminStudentsScreen /></QW></ThemeProvider>);
    expect(await view.findByText('Dawit Bekele')).toBeTruthy();
    expect(view.getByText('Admin')).toBeTruthy();
    expect(view.getByText('Disabled')).toBeTruthy();

    fireEvent.press(view.getByLabelText('Open Dawit Bekele'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/students/[id]', params: { id: 's1' } });
    client.setQueryData(adminKeys.account('s1'), { role: 'qr-moderator', account_status: 'active' });
    act(() => mockFocus());
    expect(view.getByText('QR moderator')).toBeTruthy();
    expect(listStudents).toHaveBeenCalledTimes(1);
  });

  it('AdminStudentsScreen does not loop when next_cursor is non-null', async () => {
    jest.mocked(listStudents).mockResolvedValue({
      items: [{ id: 's1', full_name: 'Dawit Bekele', department: 'CS', batch_year: 2017, year_of_study: 3 }],
      next_cursor: 'cursor-page-2',
    } as any);

    const view = render(<AdminStudentsScreen />, { wrapper: Wrap });
    expect(await view.findByText('Dawit Bekele')).toBeTruthy();
    expect(view.getByText('Batch 2017')).toBeTruthy();
    expect(listStudents).toHaveBeenCalledTimes(1);
  });

  it('PendingUsersScreen filters pending users and recovers from errors', async () => {
    jest.mocked(getPendingUsers).mockRejectedValueOnce(new Error('Network down'));
    const errView = render(<PendingUsersScreen />, { wrapper: Wrap });
    expect(await errView.findByText('Network down')).toBeTruthy();

    jest.mocked(getPendingUsers).mockResolvedValueOnce([
      { user_id: 'u1', first_name: 'Sara', last_name: 'Ali', email: 'sara@aau.edu.et' } as any,
      { user_id: 'u2', first_name: 'Mark', last_name: 'Girma', email: 'mark@aau.edu.et' } as any,
    ]);
    fireEvent.press(errView.getByRole('button', { name: /Try again|Retry/i }));
    expect(await errView.findByText('2 pending')).toBeTruthy();

    fireEvent.changeText(errView.getByLabelText('Search pending users'), 'sara');
    expect(errView.getByText('Sara Ali')).toBeTruthy();
    expect(errView.queryByText('Mark Girma')).toBeNull();
  });

  it('AdminCoursesListScreen searches courses and creates a new course', async () => {
    jest.mocked(apiGet).mockResolvedValue({
      items: [
        { id: 'c1', code: 'CRS-1', title: 'Doctrine', status: 'active', created_at: '2026-12-01T00:00:00Z' },
      ],
    });
    jest.mocked(createCourse).mockResolvedValueOnce({} as any);

    const view = render(<AdminCoursesListScreen />, { wrapper: Wrap });
    expect(await view.findByText('Doctrine')).toBeTruthy();
    expect(view.getByText('active')).toBeTruthy();

    fireEvent.press(view.getByRole('button', { name: '+ New' }));
    fireEvent.changeText(view.getByLabelText('Course title'), 'Church History');
    await act(async () => {
      fireEvent.press(view.getByRole('button', { name: 'Create Course' }));
    });
    await waitFor(() => {
      expect(createCourse).toHaveBeenCalledWith('admin-tok', { title: 'Church History', description: undefined });
    });
  });

  it('FamiliesListScreen filters families live and routes on press', async () => {
    jest.mocked(listFamilies).mockResolvedValue({
      items: [
        { id: 'f1', code: 'F01', name: 'Faith', apostle_id: 'a1' },
        { id: 'f2', code: 'F02', name: 'Hope', apostle_id: 'a2' },
      ],
    } as any);
    jest.mocked(listApostles).mockResolvedValue({ items: [] } as any);

    const view = render(<FamiliesListScreen />, { wrapper: Wrap });
    expect(await view.findByText('Faith')).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Search families'), 'hope');
    expect(view.queryByText('Faith')).toBeNull();
    fireEvent.press(view.getByLabelText('F02 Hope'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(main)/(admin)/families/[id]', params: { id: 'f2' } });
  });
});
