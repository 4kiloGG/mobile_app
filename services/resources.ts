import { apiGet, apiPost, apiRequest, apiDelete } from './api/client';

export type ResourceType = 'academic' | 'spiritual_book' | 'song';

export interface ResourceBase {
  type: ResourceType;
  title: string;
  description?: string | null;
  author?: string | null;
  year?: number | null;
  media_url?: string | null;      // songs only
  lyrics_text?: string | null;    // songs only
}

export interface Resource extends ResourceBase {
  id: string;
  created_at: string;
  updated_at?: string | null;
}

export interface ResourceListResponse {
  items: Resource[];
  next_cursor?: string | null;
}

export function listResources(params: { type?: ResourceType; q?: string | null; limit?: number; cursor?: string | null }, token?: string) {
  const search = new URLSearchParams();
  if (params?.type) search.set('type', params.type);
  if (params?.q) search.set('q', params.q);
  if (params?.limit) search.set('limit', String(params.limit));
  if (params?.cursor) search.set('cursor', String(params.cursor));
  const qs = search.toString();
  return apiGet<ResourceListResponse>(`/resources${qs ? `?${qs}` : ''}`, token);
}

export function getResource(id: string, token?: string) {
  return apiGet<any>(`/resources/${id}`, token);
}

export function createResource(body: ResourceBase & { academic_meta?: any }, token?: string) {
  return apiPost<any>(`/resources`, body, token);
}

export function updateResource(id: string, body: Partial<ResourceBase>, token?: string) {
  return apiRequest<any>(`/resources/${id}`, { method: 'PUT', body: JSON.stringify(body), token });
}

export function deleteResource(id: string, token?: string) {
  return apiDelete<void>(`/resources/${id}`, token);
}

export async function uploadResourceAsset(resourceId: string, kind: 'pdf'|'doc'|'image', file: { uri: string; name?: string; type?: string }, token?: string) {
  // Use fetch with multipart form-data for file upload
  const form = new FormData();
  // @ts-ignore RN FormData File
  form.append('file', { uri: file.uri, name: file.name || 'upload', type: file.type || 'application/octet-stream' });
  const res = await fetch((process.env.EXPO_PUBLIC_API_BASE_URL || '') + `/resources/${resourceId}/assets?kind=${encodeURIComponent(kind)}`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
    body: form as any,
  });
  const text = await res.text();
  const json = (() => { try { return JSON.parse(text); } catch { return text; } })();
  if (!res.ok) throw json;
  return json;
}

export function getSignedDownloadUrl(resourceId: string, assetId: string, token?: string) {
  return apiGet<{ url: string; expires_in: number }>(`/resources/${resourceId}/download-url?assetId=${encodeURIComponent(assetId)}`, token);
}
