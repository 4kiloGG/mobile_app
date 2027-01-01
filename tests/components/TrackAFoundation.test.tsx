import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import MainTabBar from '@/components/navigation/MainTabBar';
import MoreScreen from '@/app/(main)/more/index';
import { Button } from '@/components/primitives/Button';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { SearchBar } from '@/components/primitives/SearchBar';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { ThemeProvider } from '@/contexts/ThemeContext';

const mockPush = jest.fn();
const mockNavigate = jest.fn();
let mockAuthState = {
  user: { id: 'u1', role: 'student' },
  isAdmin: false,
};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, navigate: mockNavigate }),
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

jest.mock('@/components/primitives/NotificationBadge', () => ({
  NotificationBadge: () => null,
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

function wrap(node: React.ReactElement) {
  return render(<ThemeProvider>{node}</ThemeProvider>);
}

describe('Track A foundation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthState = { user: { id: 'u1', role: 'student' }, isAdmin: false };
  });

  it('MainTabBar renders exactly 5 accessible primary tabs and hides secondary routes', () => {
    const navigation = {
      emit: jest.fn(() => ({ defaultPrevented: false })),
      navigate: jest.fn(),
    } as any;

    const routes = [
      { key: 'k-index', name: 'index' },
      { key: 'k-ann', name: 'announcements' },
      { key: 'k-events', name: 'events' },
      { key: 'k-community', name: 'community' },
      { key: 'k-notif', name: 'notifications' },
      { key: 'k-hub', name: 'hub' },
      { key: 'k-more', name: 'more' },
      { key: 'k-admin', name: '(admin)' },
    ];
    const descriptors = Object.fromEntries(
      routes.map(r => [r.key, { options: {} }]),
    );

    const view = wrap(
      <MainTabBar
        state={{ index: 2, routes } as any}
        descriptors={descriptors as any}
        navigation={navigation}
        insets={{ top: 0, bottom: 0, left: 0, right: 0 }}
      />,
    );

    const tabs = view.getAllByRole('tab');
    expect(tabs).toHaveLength(5);
    expect(view.getByLabelText('Home')).toBeTruthy();
    expect(view.getByLabelText('Events').props.accessibilityState).toEqual({ selected: true });
    expect(view.getByLabelText('Community')).toBeTruthy();
    expect(view.getByLabelText('Hub')).toBeTruthy();
    expect(view.getByLabelText('More')).toBeTruthy();
    expect(view.queryByLabelText('Announcements')).toBeNull();
    expect(view.queryByLabelText('Notifications')).toBeNull();
    expect(view.queryByLabelText('Admin')).toBeNull();

    fireEvent.press(view.getByLabelText('Hub'));
    expect(navigation.navigate).toHaveBeenCalledWith('hub');

    fireEvent.press(view.getByLabelText('More'));
    expect(mockNavigate).toHaveBeenCalledWith('/(main)/more');
  });

  it.each([
    ['opened at an inner screen', ['scorecard'], true],
    ['with its main screen underneath', ['index', 'my-courses'], false],
  ])('a tab %s goes back to its main screen when needed', (_case, screens, resets) => {
    const navigation = {
      emit: jest.fn(() => ({ defaultPrevented: false })),
      navigate: jest.fn(),
      dispatch: jest.fn(),
    } as any;
    const routes = [
      { key: 'k-index', name: 'index' },
      { key: 'k-hub', name: 'hub', state: { key: 'hub-stack', index: 0, routes: screens.map(name => ({ name })) } },
    ];
    const view = wrap(
      <MainTabBar
        state={{ index: 0, routes } as any}
        descriptors={{ 'k-index': { options: {} }, 'k-hub': { options: {} } } as any}
        navigation={navigation}
        insets={{ top: 0, bottom: 0, left: 0, right: 0 }}
      />,
    );
    fireEvent.press(view.getByLabelText('Hub'));

    expect(navigation.navigate).toHaveBeenCalledWith('hub');
    if (resets) {
      expect(navigation.dispatch).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'RESET', target: 'hub-stack', payload: { index: 0, routes: [{ name: 'index' }] } }),
      );
    } else {
      expect(navigation.dispatch).not.toHaveBeenCalled();
    }
  });

  it('MoreScreen shows secondary links and shows Admin Dashboard for staff', () => {
    const studentView = wrap(<MoreScreen />);
    expect(studentView.getByText('Announcements')).toBeTruthy();
    expect(studentView.getByText('Notifications')).toBeTruthy();
    expect(studentView.getByText('Resource Library')).toBeTruthy();
    expect(studentView.getByText('Settings')).toBeTruthy();
    expect(studentView.queryByText('Admin Dashboard')).toBeNull();

    mockAuthState = { user: { id: 'u2', role: 'course_manager' }, isAdmin: false };
    const staffView = wrap(<MoreScreen />);
    fireEvent.press(staffView.getByLabelText(/Admin Dashboard/));
    expect(mockPush).toHaveBeenCalledWith('/(main)/(admin)');
  });

  it('Button enforces >= 44pt minHeight even for sm and exposes busy/disabled state', () => {
    const view = wrap(<Button title="Save" size="sm" loading />);
    const btn = view.getByRole('button', { name: 'Save' });
    const flatStyle = Array.isArray(btn.props.style)
      ? Object.assign({}, ...btn.props.style.filter(Boolean))
      : btn.props.style;
    expect(flatStyle.minHeight).toBeGreaterThanOrEqual(44);
    expect(btn.props.accessibilityState).toEqual({ disabled: true, busy: true });
  });

  it('SearchBar updates query and clears via accessible button', () => {
    const onChangeText = jest.fn();
    const view = wrap(
      <SearchBar value="bible" onChangeText={onChangeText} accessibilityLabel="Search courses" />,
    );
    fireEvent.changeText(view.getByLabelText('Search courses'), 'psalms');
    expect(onChangeText).toHaveBeenCalledWith('psalms');

    fireEvent.press(view.getByLabelText('Clear search'));
    expect(onChangeText).toHaveBeenCalledWith('');
  });

  it('StatusBadge, EmptyState, ProfessionalHeader, and ListSkeleton render cleanly', () => {
    const onBack = jest.fn();
    const view = wrap(
      <>
        <ProfessionalHeader title="Events" icon="calendar-outline" onBack={onBack} />
        <StatusBadge label="Active" tone="success" />
        <EmptyState icon="sparkles-outline" title="All caught up" description="Nothing here yet." compact />
        <ListSkeleton count={2} />
      </>,
    );

    expect(view.getByRole('header', { name: 'Events' })).toBeTruthy();
    fireEvent.press(view.getByLabelText('Go back'));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(view.getByText('Active')).toBeTruthy();
    expect(view.getByText('All caught up')).toBeTruthy();
    expect(view.getByLabelText('Loading')).toBeTruthy();
  });
});
