import { onlineManager, QueryObserver } from '@tanstack/react-query';
import * as Network from 'expo-network';

import { getQueryClient, shouldRetry } from '@/services/cache/queryClient';

jest.mock('expo-network', () => ({
  addNetworkStateListener: jest.fn(() => ({ remove: jest.fn() })),
}));

describe('shouldRetry', () => {
  const apiError = (status: number) => ({ code: 'API_ERROR', message: 'x', status });

  it.each([400, 401, 403, 404, 409, 422, 429])('never retries a %i', status => {
    expect(shouldRetry(0, apiError(status))).toBe(false);
  });

  it.each([500, 502, 503])('retries a %i twice, then gives up', status => {
    expect(shouldRetry(0, apiError(status))).toBe(true);
    expect(shouldRetry(1, apiError(status))).toBe(true);
    expect(shouldRetry(2, apiError(status))).toBe(false);
  });

  it('retries when the request never reached the server', () => {
    expect(shouldRetry(0, new TypeError('Network request failed'))).toBe(true);
  });

  it('does not retry an answer the app could not read', () => {
    expect(shouldRetry(0, new Error('invalid_blog_post'))).toBe(false);
  });
});

describe('getQueryClient', () => {
  const client = getQueryClient();

  afterEach(() => { client.clear(); });

  it('uses the retry rule for queries and never repeats a write', () => {
    expect(client.getDefaultOptions().queries?.retry).toBe(shouldRetry);
    expect(client.getDefaultOptions().mutations?.retry).toBe(0);
  });

  it('reloads a list that was marked stale while its screen was closed', async () => {
    const queryFn = jest.fn().mockResolvedValue('rows');
    const options = client.defaultQueryOptions({ queryKey: ['list'], queryFn });
    await client.fetchQuery(options);
    await client.invalidateQueries({ queryKey: ['list'] });
    expect(queryFn).toHaveBeenCalledTimes(1);

    const close = new QueryObserver(client, options).subscribe(() => undefined);

    expect(queryFn).toHaveBeenCalledTimes(2);
    close();
  });

  it('follows the phone going offline and back online', () => {
    // React Query listens only while something subscribes to it.
    const stop = onlineManager.subscribe(() => undefined);
    const listener = jest.mocked(Network.addNetworkStateListener).mock.calls.at(-1)?.[0];
    expect(listener).toBeDefined();

    listener?.({ isConnected: false, isInternetReachable: false });
    expect(onlineManager.isOnline()).toBe(false);

    listener?.({ isConnected: true, isInternetReachable: true });
    expect(onlineManager.isOnline()).toBe(true);
    stop();
  });
});
