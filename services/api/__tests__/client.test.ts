import { apiGet, apiPost, apiRequest } from '../client';

describe('api client', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    (global.fetch as any).mockReset();
    global.fetch = originalFetch;
  });

  it('performs GET and returns JSON', async () => {
    (global.fetch as any).mockResolvedValueOnce({ ok: true, text: () => Promise.resolve('{"hello":"world"}') });
    const res = await apiGet('/health');
    expect(res).toEqual({ hello: 'world' });
    expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/health$/), expect.any(Object));
  });

  it('handles error responses and throws normalized error', async () => {
    (global.fetch as any).mockResolvedValueOnce({ ok: false, status: 400, text: () => Promise.resolve('{"detail":"Bad Request"}') });
    await expect(apiPost('/auth/login', { a: 1 })).rejects.toMatchObject({ message: 'Bad Request', status: 400 });
  });

  it('attaches auth header when token provided', async () => {
    (global.fetch as any).mockResolvedValueOnce({ ok: true, text: () => Promise.resolve('{}') });
    await apiRequest('/secure', { method: 'GET', token: 'abc123' });
    const callArgs = (global.fetch as any).mock.calls[0];
    expect(callArgs[1].headers.Authorization).toBe('Bearer abc123');
  });
});
