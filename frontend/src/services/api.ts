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

// Short-lived in-memory GET cache plus a per-page localStorage cache for public
// news lists. The API remains the source of truth: cached stories render quickly,
// then callers refresh them from the server every 60 seconds.
const getCache = new Map<string, { expires: number; data: unknown }>();
const CACHE_MS = 15_000;
const POSTS_STORAGE_PREFIX = 'glaj-news:posts:v2:';
const POSTS_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type PostsResult = {
  posts: Post[];
  fromCache: boolean;
  error?: string;
};

type StoredPosts = { cachedAt: number; posts: Post[] };

function isPostsListPath(path: string): boolean {
  return /^\/posts(?:\?|$)/.test(path);
}

function postsStorageKey(path: string): string {
  return `${POSTS_STORAGE_PREFIX}${path}`;
}

function readStoredPosts(path: string): StoredPosts | null {
  if (!isPostsListPath(path)) return null;
  try {
    const raw = localStorage.getItem(postsStorageKey(path));
    if (!raw) {
      // Migrate the homepage cache created by the previous release.
      if (path === '/posts?limit=100') {
        const legacyRaw = localStorage.getItem('glaj-news-home-posts');
        if (legacyRaw) {
          const legacyPosts = JSON.parse(legacyRaw);
          if (Array.isArray(legacyPosts)) {
            const migrated: StoredPosts = { cachedAt: Date.now(), posts: legacyPosts as Post[] };
            localStorage.setItem(postsStorageKey(path), JSON.stringify(migrated));
            return migrated;
          }
        }
      }
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<StoredPosts>;
    if (!Array.isArray(parsed.posts) || typeof parsed.cachedAt !== 'number') return null;
    if (Date.now() - parsed.cachedAt > POSTS_CACHE_MAX_AGE_MS) return null;
    return { cachedAt: parsed.cachedAt, posts: parsed.posts as Post[] };
  } catch {
    return null;
  }
}

function writeStoredPosts(path: string, posts: Post[]): void {
  if (!isPostsListPath(path)) return;
  try {
    const value: StoredPosts = { cachedAt: Date.now(), posts };
    localStorage.setItem(postsStorageKey(path), JSON.stringify(value));
  } catch {
    // Storage can be disabled or full; network loading must still work.
  }
}

/** Read a previously saved public list so a page can render before its API call. */
export function readCachedPosts(path: string): Post[] {
  return readStoredPosts(path)?.posts ?? [];
}

/** Fetch the current public list, falling back to a saved copy if offline. */
export async function getPosts(path: string): Promise<PostsResult> {
  try {
    const result = await request<{ posts?: Post[] }>(path);
    const posts = Array.isArray(result.posts) ? result.posts : [];
    writeStoredPosts(path, posts);
    return { posts, fromCache: false };
  } catch (error) {
    const cached = readStoredPosts(path);
    if (cached) {
      return {
        posts: cached.posts,
        fromCache: true,
        error: error instanceof Error ? error.message : 'Could not refresh news.',
      };
    }
    throw error;
  }
}

/** Clear public news caches after a successful content mutation. */
export function invalidatePostsCache(): void {
  getCache.clear();
  try {
    for (let index = localStorage.length - 1; index >= 0; index -= 1) {
      const key = localStorage.key(index);
      if (key?.startsWith(POSTS_STORAGE_PREFIX)) localStorage.removeItem(key);
    }
  } catch {
    // Ignore unavailable browser storage.
  }
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!API) throw new Error('The news service is not configured. Please try again later.');
  const method = (options.method || 'GET').toUpperCase();
  const cacheKey = `${method}:${path}`;
  if (method === 'GET') {
    const cached = getCache.get(cacheKey);
    if (cached && cached.expires > Date.now()) return cached.data as T;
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
    if (res.status === 204) {
      if (method !== 'GET') invalidatePostsCache();
      return undefined as T;
    }
    const data = await res.json() as T;
    if (method === 'GET') getCache.set(cacheKey, { expires: Date.now() + CACHE_MS, data });
    else invalidatePostsCache();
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

  invalidatePostsCache();
  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType: signed.resourceType,
  };
}
