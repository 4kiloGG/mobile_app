/**
 * M1 Telegram linking tests
 *
 * Coverage:
 *  1. createTelegramLink returns { url, expires_at } on success.
 *  2. createTelegramLink surfaces the telegram_not_configured error code when
 *     the backend answers 503 with that detail string.
 *  3. unlinkTelegram resolves without throwing on 204.
 */

// Set env before importing the client
const originalEnv = process.env;
beforeAll(() => {
  process.env = {
    ...originalEnv,
    EXPO_PUBLIC_API_BASE_URL: 'http://localhost:8000',
    NODE_ENV: 'test',
  };
});
afterAll(() => {
  process.env = originalEnv;
});

import { _bindAuthAccess } from '../../services/api/client';
import { createTelegramLink, unlinkTelegram } from '../../services/profile';

const mockFetch = jest.fn();
(global as any).fetch = mockFetch;

beforeEach(() => {
  mockFetch.mockReset();
  _bindAuthAccess(() => ({
    token: 'test-token',
    refreshToken: null,
    onTokens: jest.fn(),
    onInvalid: jest.fn(),
  }));
});

function makeResponse(body: unknown, status: number): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => (status === 204 ? '' : JSON.stringify(body)),
  } as unknown as Response;
}

describe('createTelegramLink', () => {
  it('returns url and expires_at on success', async () => {
    const payload = {
      url: 'https://t.me/TestBot?start=abc123',
      expires_at: '2026-12-30T12:00:00Z',
    };
    mockFetch.mockResolvedValueOnce(makeResponse(payload, 200));

    const result = await createTelegramLink('test-token');
    expect(result.url).toBe(payload.url);
    expect(result.expires_at).toBe(payload.expires_at);
  });

  it('throws with code telegram_not_configured when backend answers 503', async () => {
    mockFetch.mockResolvedValueOnce(
      makeResponse({ detail: 'telegram_not_configured' }, 503),
    );

    await expect(createTelegramLink('test-token')).rejects.toMatchObject({
      message: expect.stringContaining('telegram_not_configured'),
    });
  });
});

describe('unlinkTelegram', () => {
  it('resolves without throwing on 204 No Content', async () => {
    mockFetch.mockResolvedValueOnce(makeResponse(null, 204));
    await expect(unlinkTelegram('test-token')).resolves.toBeUndefined();
  });
});
