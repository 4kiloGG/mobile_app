import React from 'react';
import { AppState } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { render as renderNode, waitFor, act, fireEvent, screen } from '@testing-library/react-native';
import { attendanceKeys } from '@/services/cache/keys-attendance';
import { getQueryClient } from '@/services/cache/queryClient';
import QRCodeGenerator from '@/components/QRCodeGenerator';
import { generateOfferingQR } from '@/services/attendance';

jest.mock('@/services/attendance', () => ({
  generateOfferingQR: jest.fn(),
  generateEventQR: jest.fn(),
}));

jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({
    colors: {
      bg: '#fff',
      surface: '#fff',
      surfaceAlt: '#f5f5f5',
      surfacePressed: '#eee',
      borderSubtle: '#ddd',
      charcoal: '#111',
      textMuted: '#666',
      primary: '#0a5d47',
      primaryHover: '#084c3a',
      primaryPressed: '#063d2e',
      primaryContrast: '#fff',
      accent: '#0a5d47',
      accentBlue: '#2563eb',
      accentGreen: '#16a34a',
      danger: '#dc2626',
      errorPressed: '#b91c1c',
      statusError: '#dc2626',
      successPressed: '#15803d',
      statusSuccess: '#16a34a',
    },
    radii: { sm: 4, md: 8, lg: 12 },
    shadows: { sm: {} },
  }),
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: any) => children,
}));
const mockKeepAwake = jest.fn();
jest.mock('expo-keep-awake', () => ({ useKeepAwake: () => mockKeepAwake() }));

const mockedGenerateOfferingQR = generateOfferingQR as jest.Mock;

// The app's own client: refreshing any other one would not reach the screens.
const client = getQueryClient();
const render = (node: React.ReactElement) =>
  renderNode(node, { wrapper: ({ children }: any) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });

const shownCode = () =>
  screen.queryByLabelText('Check-in QR code')?.props.source.uri.replace('data:image/png;base64,', '');

describe('QRCodeGenerator', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-23T20:00:00Z'));
    mockedGenerateOfferingQR.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('auto-fetches on open and refreshes before expires_at', async () => {
    mockedGenerateOfferingQR
      .mockResolvedValueOnce({
        qr_code: 'payload-1',
        payload: 'payload-1',
        target_type: 'offering',
        target_id: 'off-1',
        expires_at: '2026-12-23T20:00:10Z',
      })
      .mockResolvedValueOnce({
        qr_code: 'payload-2',
        payload: 'payload-2',
        target_type: 'offering',
        target_id: 'off-1',
        expires_at: '2026-12-23T20:00:30Z',
      });

    const { unmount } = render(
      <QRCodeGenerator
        visible
        onClose={jest.fn()}
        targetType="offering"
        targetId="off-1"
        targetTitle="Saturday Cohort"
        token="tok"
      />
    );

    await waitFor(() => {
      expect(mockedGenerateOfferingQR).toHaveBeenCalledTimes(1);
      expect(shownCode()).toBe('payload-1');
    });

    // Advance past expires_at - 4s buffer (6s)
    await act(async () => {
      jest.advanceTimersByTime(6500);
    });

    await waitFor(() => {
      expect(mockedGenerateOfferingQR).toHaveBeenCalledTimes(2);
      expect(shownCode()).toBe('payload-2');
    });

    unmount();
  });

  const qr = (payload: string, expires_at: string) => ({
    qr_code: payload,
    payload,
    target_type: 'offering' as const,
    target_id: 'off-1',
    expires_at,
  });

  function renderOpen() {
    return render(
      <QRCodeGenerator
        visible
        onClose={jest.fn()}
        targetType="offering"
        targetId="off-1"
        targetTitle="Saturday Cohort"
        token="tok"
      />
    );
  }

  it('keeps retrying after a failed refresh and shows the new code', async () => {
    mockedGenerateOfferingQR
      .mockResolvedValueOnce(qr('payload-1', '2026-12-23T20:00:10Z'))
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(qr('payload-2', '2026-12-23T20:00:30Z'));

    const { unmount } = renderOpen();

    await waitFor(() => expect(shownCode()).toBe('payload-1'));

    await act(async () => {
      jest.advanceTimersByTime(6500);
    });
    await waitFor(() => expect(mockedGenerateOfferingQR).toHaveBeenCalledTimes(2));

    // The failed refresh schedules another try 3s later.
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });

    await waitFor(() => {
      expect(mockedGenerateOfferingQR).toHaveBeenCalledTimes(3);
      expect(shownCode()).toBe('payload-2');
    });

    unmount();
  });

  it('hides an expired code while retrying, then shows the recovered code', async () => {
    mockedGenerateOfferingQR
      .mockResolvedValueOnce(qr('payload-1', '2026-12-23T20:00:06Z'))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(qr('payload-2', '2026-12-23T20:00:30Z'));

    const { unmount } = renderOpen();
    await waitFor(() => expect(shownCode()).toBe('payload-1'));

    // The refresh at 2s fails and the code expires at 6s: it must not stay on screen.
    await act(async () => {
      jest.advanceTimersByTime(6500);
    });
    await waitFor(() => {
      expect(mockedGenerateOfferingQR).toHaveBeenCalledTimes(2);
      expect(shownCode()).not.toBe('payload-1');
    });

    // Retry 3s after the failure succeeds.
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    await waitFor(() => {
      expect(mockedGenerateOfferingQR).toHaveBeenCalledTimes(3);
      expect(shownCode()).toBe('payload-2');
    });

    unmount();
  });

  it('fetches a fresh code when the app returns to the foreground', async () => {
    const listeners: Array<(state: string) => void> = [];
    const addListenerSpy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation(((event: string, listener: (state: string) => void) => {
        if (event === 'change') listeners.push(listener);
        return { remove: jest.fn() } as any;
      }) as any);

    mockedGenerateOfferingQR
      .mockResolvedValueOnce(qr('payload-1', '2026-12-23T20:00:30Z'))
      .mockResolvedValueOnce(qr('payload-2', '2026-12-23T20:00:40Z'));

    try {
      const { unmount } = renderOpen();
      await waitFor(() => expect(shownCode()).toBe('payload-1'));

      await act(async () => {
        listeners.forEach(listener => listener('active'));
      });

      await waitFor(() => {
        expect(mockedGenerateOfferingQR).toHaveBeenCalledTimes(2);
        expect(shownCode()).toBe('payload-2');
      });
      unmount();
    } finally {
      addListenerSpy.mockRestore();
    }
  });

  it('keeps the phone awake and offers no copy of a code that is about to expire', async () => {
    mockedGenerateOfferingQR.mockResolvedValue(qr('payload-1', '2026-12-23T20:00:20Z'));
    const props = { onClose: jest.fn(), targetType: 'offering' as const, targetId: 'off-1', targetTitle: 'Cohort', token: 'tok' };
    mockKeepAwake.mockClear();
    const { rerender, unmount } = render(<QRCodeGenerator visible={false} {...props} />);
    expect(mockKeepAwake).not.toHaveBeenCalled();

    rerender(<QRCodeGenerator visible {...props} />);
    await waitFor(() => expect(shownCode()).toBe('payload-1'));
    expect(mockKeepAwake).toHaveBeenCalled();
    expect(screen.queryByText(/Save|Share|payload/)).toBeNull();
    unmount();
  });

  it('refreshes the attendance list when the code is closed', async () => {
    mockedGenerateOfferingQR.mockResolvedValue(qr('payload-1', '2026-12-23T20:00:20Z'));
    const refresh = jest.spyOn(client, 'invalidateQueries');
    const { unmount } = render(
      <QRCodeGenerator visible onClose={jest.fn()} targetType="offering" targetId="off-1" targetTitle="Cohort" token="tok" />
    );
    await waitFor(() => expect(shownCode()).toBe('payload-1'));
    expect(refresh).not.toHaveBeenCalled();

    fireEvent.press(screen.getByLabelText('Close'));
    expect(refresh).toHaveBeenCalledWith({ queryKey: attendanceKeys.lists() });
    unmount();
  });
});
