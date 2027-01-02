import { apiGet, apiUpload } from '@/services/api/client';

const mockFetch = jest.fn();
beforeEach(() => { global.fetch = mockFetch as any; mockFetch.mockReset(); });

it('says in plain words that there is no connection, as an error that reads can be retried on', async () => {
  mockFetch.mockRejectedValue(new TypeError('Network request failed'));
  for (const call of [() => apiGet('/events'), () => apiUpload('/media', {} as FormData, 't')]) {
    const error = await call().catch(e => e);
    expect(error).toBeInstanceOf(TypeError);
    expect(error.message).toBe('No connection. Check your internet and try again.');
  }
});

it('leaves other errors as they are, such as a cancelled request', async () => {
  const cancelled = Object.assign(new Error('Aborted'), { name: 'AbortError' });
  mockFetch.mockRejectedValue(cancelled);
  await expect(apiGet('/events')).rejects.toBe(cancelled);
});
