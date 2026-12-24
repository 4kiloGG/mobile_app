import { _bindAuthAccess, apiGet, apiPost, apiRequest } from '../client';

describe('api client', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn();
    _bindAuthAccess(() => null);
  });

  afterEach(() => {
    (global.fetch as any).mockReset();
    global.fetch = originalFetch;
    _bindAuthAccess(() => null);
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

  it('triggers onAccountNotActive on 403 account_not_active', async () => {
    const onAccountNotActive = jest.fn();
    _bindAuthAccess(() => ({ token: 'tok', onAccountNotActive }));
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: () => Promise.resolve('{"error":{"code":"403","message":"account_not_active"}}'),
    });

    await expect(apiGet('/events', 'tok')).rejects.toMatchObject({
      code: 'account_not_active',
      status: 403,
    });
    expect(onAccountNotActive).toHaveBeenCalledWith('inactive');
  });

  it('maps 403 event_qr_not_live to friendly message without triggering account gate', async () => {
    const onAccountNotActive = jest.fn();
    _bindAuthAccess(() => ({ token: 'tok', onAccountNotActive }));
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: () => Promise.resolve('{"error":{"code":"403","message":"event_qr_not_live"}}'),
    });

    await expect(apiPost('/attendance/qr', { qr_code: 'x' }, 'tok')).rejects.toMatchObject({
      code: 'event_qr_not_live',
      message: "Check-in isn't open.",
      status: 403,
    });
    expect(onAccountNotActive).not.toHaveBeenCalled();
  });

  it('preserves login 403 message without triggering global onAccountNotActive', async () => {
    const onAccountNotActive = jest.fn();
    _bindAuthAccess(() => ({ onAccountNotActive }));
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: () => Promise.resolve('{"error":{"code":"403","message":"Account is pending approval. Please wait for admin approval."}}'),
    });

    await expect(apiPost('/auth/login', { email: 'a@b.com', password: 'secret' })).rejects.toMatchObject({
      status: 403,
      message: 'Account is pending approval. Please wait for admin approval.',
    });
    expect(onAccountNotActive).not.toHaveBeenCalled();
  });

  it('triggers onAccountNotActive instead of onInvalid when /auth/refresh returns 403', async () => {
    const onInvalid = jest.fn();
    const onAccountNotActive = jest.fn();
    _bindAuthAccess(() => ({ token: 'old', refreshToken: 'ref', onInvalid, onAccountNotActive }));
    (global.fetch as any)
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: () => Promise.resolve('{"error":{"code":"401","message":"invalid_token"}}'),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 403,
        text: () => Promise.resolve('{"error":{"code":"403","message":"Account is pending approval."}}'),
      });

    await expect(apiGet('/attendance/me', 'old')).rejects.toMatchObject({ status: 401 });
    expect(onAccountNotActive).toHaveBeenCalledWith('pending');
    expect(onInvalid).not.toHaveBeenCalled();
  });
});
