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

function normalizeError(input: any, status?: number): ApiErrorShape {
  if (input && typeof input === 'object') {
    const detail = (input as any).detail || (input as any).message || JSON.stringify(input);
    return { code: 'API_ERROR', message: detail, status };
  }
  return { code: 'API_ERROR', message: String(input || 'Unknown error'), status };
}

export async function apiRequest<T = any>(path: string, options: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, headers, ...rest } = options;
  const h: Record<string, string> = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    ...(headers as any),
  };
  if (token) h['Authorization'] = `Bearer ${token}`;

  const res = await fetch(buildUrl(path), { ...rest, headers: h });
  const data = await parseJSON(res);
  if (!res.ok) {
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

export { normalizeError };
