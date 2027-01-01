import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { NotificationProvider, useNotifications } from '@/contexts/NotificationContext';

let mockAuth: any;
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('@/services/expo-push', () => ({ expoPushService: { setBadgeCount: jest.fn() } }));
const mockPoll = jest.fn();
jest.mock('@/services/notifications', () => ({
  setAuthTokenProvider: jest.fn(),
  notificationService: {
    poll: (params: any) => mockPoll(params),
    setLastPollTime: jest.fn(),
    clearLastPollTime: jest.fn(),
  },
}));

const signedOut = { token: null, isAuthenticated: false, user: null };
const as = (id: string) => ({ token: `token-${id}`, isAuthenticated: true, user: { id } });
const reply = (...ids: string[]) => ({
  notifications: ids.map(id => ({ id, title: id, is_read: false })),
  unread_count: ids.length,
  server_time: 1000,
  suggested_interval: 5000,
});
const open = () => renderHook(() => useNotifications(), { wrapper: ({ children }) => <NotificationProvider>{children}</NotificationProvider> });
const shown = (view: ReturnType<typeof open>) => view.result.current.notifications.map(n => n.id);

beforeEach(() => mockPoll.mockReset());

test('loads after signing in, without restarting the app', async () => {
  mockAuth = signedOut;
  const view = open();
  expect(mockPoll).not.toHaveBeenCalled();

  mockPoll.mockResolvedValue(reply('a'));
  mockAuth = as('abel');
  view.rerender({});
  await waitFor(() => expect(shown(view)).toEqual(['a']));
  expect(view.result.current.unreadCount).toBe(1);
});

test('pull to refresh reloads the whole list instead of emptying it', async () => {
  mockAuth = as('abel');
  mockPoll.mockImplementation(async ({ since }) => (since ? reply() : reply('a', 'b')));
  const view = open();
  await waitFor(() => expect(shown(view)).toEqual(['a', 'b']));
  await act(() => view.result.current.refreshNotifications());
  expect(shown(view)).toEqual(['a', 'b']);
});

test("a late reply for the previous account is dropped", async () => {
  let answerManager: (value: any) => void = () => {};
  mockPoll.mockImplementationOnce(() => new Promise(resolve => { answerManager = resolve; }));
  mockAuth = as('manager');
  const view = open();

  mockPoll.mockResolvedValue(reply('for-abel'));
  mockAuth = as('abel');
  view.rerender({});
  await waitFor(() => expect(shown(view)).toEqual(['for-abel']));
  await act(async () => answerManager(reply('for-manager')));
  expect(shown(view)).toEqual(['for-abel']);
});

test('keeps checking once a minute and adds what is new', async () => {
  jest.useFakeTimers();
  try {
    mockAuth = as('abel');
    mockPoll.mockResolvedValueOnce(reply('a')).mockResolvedValueOnce(reply('b')).mockResolvedValue(reply('c'));
    const view = open();
    await act(async () => { await jest.advanceTimersByTimeAsync(59_000); });
    expect(shown(view)).toEqual(['a']);
    await act(async () => { await jest.advanceTimersByTimeAsync(2_000); });
    expect(shown(view)).toEqual(['b', 'a']);
    await act(async () => { await jest.advanceTimersByTimeAsync(60_000); });
    expect(shown(view)).toEqual(['c', 'b', 'a']);
  } finally {
    jest.useRealTimers();
  }
});
