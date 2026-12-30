import { apiGet, apiPost, apiRequest, apiDelete, apiUpload } from './api/client';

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
  // M1: use the shared apiUpload helper so the request gets token-refresh and
  // the same error normalisation as every other API call.
  const form = new FormData();
  // @ts-ignore RN FormData File
  form.append('file', { uri: file.uri, name: file.name || 'upload', type: file.type || 'application/octet-stream' });
  return apiUpload<any>(`/resources/${resourceId}/assets?kind=${encodeURIComponent(kind)}`, form, token);
}

export function getSignedDownloadUrl(resourceId: string, assetId: string, token?: string) {
  return apiGet<{ url: string; expires_in: number }>(`/resources/${resourceId}/download-url?assetId=${encodeURIComponent(assetId)}`, token);
}
