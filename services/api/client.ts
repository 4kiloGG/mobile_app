// Central API client using fetch for minimal footprint.
// Switch to axios only if we need interceptors with advanced cancellation or progress events.

export interface ApiErrorShape {
  code: string;
  message: string;
  status?: number;
  meta?: any;
}

const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'https://backend-service-0duc.onrender.com';

function buildUrl(path: string) {
  if (!path.startsWith('/')) path = '/' + path;
  return BASE_URL.replace(/\/$/, '') + path;
}

async function parseJSON(res: Response) {
  const text = await res.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
}

function extractDetailMessage(detail: any): string | null {
  // FastAPI validation errors come as { detail: [{ msg, loc, type, ... }, ...] }
  try {
    if (Array.isArray(detail) && detail.length) {
      const msgs = detail.map((d: any) => (typeof d?.msg === 'string' ? d.msg : JSON.stringify(d?.msg))).filter(Boolean);
      return msgs.join('\n');
    }
    if (typeof detail === 'string') return detail;
    if (detail && typeof detail === 'object') {
      // Some backends send { message }
      if (typeof (detail as any).message === 'string') return (detail as any).message;
      return JSON.stringify(detail);
    }
  } catch {}
  return null;
}

function normalizeError(input: any, status?: number): ApiErrorShape {
  if (input && typeof input === 'object') {
    const envelopeErr = (input as any).error;
    const code = envelopeErr?.code || (input as any).code || 'API_ERROR';
    let rawMessage = envelopeErr?.message || (input as any).message || (input as any).detail || 'Unknown error';
    const friendlyMap: Record<string,string> = {
      '403': 'You do not have permission to perform this action.',
      '401': 'Please sign in again.',
      '429': 'Too many requests, slow down.',
      'announcement not found': 'Announcement no longer exists.',
      'rate_limited': 'Too many actions; try again shortly.'
    };
    const lower = typeof rawMessage === 'string' ? rawMessage.toLowerCase() : '';
    const friendly = friendlyMap[code] || (lower ? friendlyMap[lower] : undefined);
    let message: any = friendly || rawMessage;
    // Coerce non-string messages (e.g., validation detail objects) to readable string
    if (typeof message !== 'string') {
      const extracted = extractDetailMessage((input as any).detail ?? message);
      message = extracted || 'Unknown error';
    }
    return { code, message, status };
  }
  return { code: 'API_ERROR', message: String(input || 'Unknown error'), status };
}

type AuthAccessor = () => { token?: string | null; refreshToken?: string | null; onTokens?: (access: string, refresh?: string) => void; onInvalid?: () => void } | null;
let getAuth: AuthAccessor = () => null;

export function _bindAuthAccess(fn: AuthAccessor) { getAuth = fn; }

async function attemptRefreshOnce(): Promise<string | null> {
  const auth = getAuth();
  if (!auth || !auth.refreshToken) return null;
  try {
    const res = await fetch(buildUrl('/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ refresh_token: auth.refreshToken })
    });
    const data = await parseJSON(res);
    if (!res.ok) return null;
    const access = data?.access_token;
    const refresh = data?.refresh_token;
    if (access && auth.onTokens) auth.onTokens(access, refresh);
    return access || null;
  } catch { return null; }
}

export async function apiRequest<T = any>(path: string, options: RequestInit & { token?: string, _retried?: boolean } = {}): Promise<T> {
  const { token, headers, _retried, ...rest } = options;
  const h: Record<string, string> = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    ...(headers as any),
  };
  if (token) h['Authorization'] = `Bearer ${token}`;

  const res = await fetch(buildUrl(path), { ...rest, headers: h });
  // Short-circuit 204 No Content success
  if (res.status === 204) {
    return undefined as T;
  }
  const data = await parseJSON(res);
  if (!res.ok) {
    if (res.status === 401) {
      if (!_retried) {
        const newAccess = await attemptRefreshOnce();
        if (newAccess) {
          return apiRequest<T>(path, { ...options, token: newAccess, _retried: true });
        }
      }
      // notify auth layer only once per failure path (safe optional chaining)
      try {
        const authCtx = getAuth();
        if (authCtx && typeof authCtx.onInvalid === 'function') {
          authCtx.onInvalid();
        }
      } catch {}
    }
    throw normalizeError(data, res.status);
  }
  return data as T;
}

export function apiGet<T = any>(path: string, token?: string) {
  return apiRequest<T>(path, { method: 'GET', token });
}

export function apiPost<T = any>(path: string, body?: any, token?: string) {
  return apiRequest<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined, token });
}

export function apiDelete<T = any>(path: string, token?: string) {
  return apiRequest<T>(path, { method: 'DELETE', token });
}

export function apiPut<T = any>(path: string, body?: any, token?: string) {
  return apiRequest<T>(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined, token });
}

export async function apiUpload<T = any>(path: string, form: FormData, token?: string, _retried?: boolean): Promise<T> {
  const headers: Record<string, string> = {
    'Accept': 'application/json',
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(buildUrl(path), { method: 'POST', headers, body: form as any });
  const data = await parseJSON(res);
  if (!res.ok) {
    if (res.status === 401) {
      if (!_retried) {
        const newAccess = await attemptRefreshOnce();
        if (newAccess) {
          return apiUpload<T>(path, form, newAccess, true);
        }
      }
      try {
        const authCtx = getAuth();
        if (authCtx && typeof authCtx.onInvalid === 'function') {
          authCtx.onInvalid();
        }
      } catch {}
    }
    throw normalizeError(data, res.status);
  }
  return data as T;
}
export class APIError extends Error implements ApiErrorShape {
  code: string;
  status?: number;
  meta?: any;

  constructor(message: string, status?: number, meta?: any) {
    super(message);
    this.name = 'APIError';
    this.code = 'API_ERROR';
    this.status = status;
    this.meta = meta;
    Object.setPrototypeOf(this, APIError.prototype);
  }
}
export { normalizeError };
