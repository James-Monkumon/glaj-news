// Keep the API host explicit in production. A localhost fallback on a deployed
// site points each visitor at their own computer and causes empty pages.
const configuredApi = import.meta.env.VITE_API_URL?.trim();
if (import.meta.env.PROD && !configuredApi) {
  console.error('VITE_API_URL is missing. Set it to the deployed backend API URL.');
}
export const API = (configuredApi || (import.meta.env.DEV ? 'http://localhost:4000/api' : '')).replace(/\/$/, '');

export type Post = {
  id: string; title: string; content: string; imageUrl: string;
  fileType: 'image' | 'video'; category: string; Blogtype: string;
  PublishBy: string; blogid?: string; createdAt: string; views?: number;
};

// Short-lived GET cache makes repeat navigation feel instant without keeping
// news stale for long. Mutations invalidate it.
const getCache = new Map<string, { expires: number; data: unknown }>();
const CACHE_MS = 15_000;

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!API) throw new Error('The news service is not configured. Please try again later.');
  const method = (options.method || 'GET').toUpperCase();
  const cacheKey = `${method}:${path}`;
  if (method === 'GET') {
    const cached = getCache.get(cacheKey);
    if (cached && cached.expires > Date.now()) return cached.data as T;
  } else {
    getCache.clear();
  }

  const token = localStorage.getItem('glaj_token');
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 90_000);
  try {
    const res = await fetch(`${API}${path}`, { ...options, method, headers, signal: options.signal || controller.signal });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || `Request failed (${res.status})`);
    }
    if (res.status === 204) return undefined as T;
    const data = await res.json() as T;
    if (method === 'GET') getCache.set(cacheKey, { expires: Date.now() + CACHE_MS, data });
    return data;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('The server is taking too long to respond. Please try again.');
    }
    if (error instanceof TypeError) {
      throw new Error('Could not reach the news server. Check your internet connection and try again.');
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function uploadMedia(
  file: File
): Promise<{ url: string; publicId: string; resourceType: string }> {
  const resourceType = file.type.startsWith('video/') ? 'video' : 'image';

  // Ask the API for a short-lived signature, then upload the file directly
  // to Cloudinary so it never passes through a Vercel Function body limit.
  const signed = await request<{
    cloudName: string;
    apiKey: string;
    timestamp: number;
    folder: string;
    signature: string;
    resourceType: string;
  }>('/uploads/signature', {
    method: 'POST',
    body: JSON.stringify({ resourceType }),
  });

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', signed.apiKey);
  form.append('timestamp', String(signed.timestamp));
  form.append('folder', signed.folder);
  form.append('signature', signed.signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${signed.cloudName}/${signed.resourceType}/upload`,
    { method: 'POST', body: form }
  );

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result?.error?.message || 'Media upload failed. Please try again.');
  }

  getCache.clear();
  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType: signed.resourceType,
  };
}
