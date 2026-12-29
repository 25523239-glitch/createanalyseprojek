import type { ApiErrorBody, ApiErrorDetail } from '../types/api';

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || 'http://localhost:3000/api';

const TOKEN_STORAGE_KEY = 'ej_auth_token';

export class ApiError extends Error {
  status: number;
  kode: string;
  detail?: ApiErrorDetail[];
  isNetworkError: boolean;

  constructor(
    status: number,
    pesan: string,
    kode = `HTTP_${status}`,
    detail?: ApiErrorDetail[],
    isNetworkError = false,
  ) {
    super(pesan);
    this.status = status;
    this.kode = kode;
    this.detail = detail;
    this.isNetworkError = isNetworkError;
  }
}

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();
const inFlightGetRequests = new Map<string, Promise<unknown>>();
const getResponseCache = new Map<string, { expiresAt: number; data: unknown }>();
let cacheTtlMs = import.meta.env.MODE === 'test' ? 0 : 8_000;

export function clearApiCache(): void {
  getResponseCache.clear();
}

export function setApiCacheTtl(ttlMs: number): void {
  cacheTtlMs = Math.max(0, ttlMs);
  if (cacheTtlMs === 0) getResponseCache.clear();
}

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  clearApiCache();
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Abaikan kegagalan storage di mode privat ketat
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  skipAuth?: boolean;
  skipCache?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, skipAuth = false, skipCache = false, headers: customHeaders, ...rest } = options;

  let url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  if (query) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') {
        params.set(k, String(v));
      }
    }
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const headers = new Headers(customHeaders);
  if (body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (!skipAuth) {
    const token = getStoredToken();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const method = (rest.method || 'GET').toUpperCase();
  const dedupeKey =
    method === 'GET' && !rest.signal ? `${headers.get('Authorization') || 'anon'}::${url}` : null;

  if (dedupeKey && !skipCache && cacheTtlMs > 0) {
    const cached = getResponseCache.get(dedupeKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    if (cached) {
      getResponseCache.delete(dedupeKey);
    }
  }

  if (dedupeKey) {
    const existing = inFlightGetRequests.get(dedupeKey);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const execute = async (): Promise<T> => {
    let response: Response;
    try {
      response = await fetch(url, {
        ...rest,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError(
        0,
        'Tidak dapat terhubung ke server EventJogja. Periksa koneksi jaringan atau pastikan backend berjalan.',
        'NETWORK_ERROR',
        undefined,
        true,
      );
    }

    if (response.status === 204) {
      if (method !== 'GET') clearApiCache();
      return undefined as T;
    }

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const errBody = payload as Partial<ApiErrorBody> | null;
      const kode = errBody?.error?.kode || `HTTP_${response.status}`;
      const pesan = errBody?.error?.pesan || `Permintaan gagal dengan status ${response.status}`;
      const detail = errBody?.error?.detail;

      if (response.status === 401 && !skipAuth && getStoredToken()) {
        setStoredToken(null);
        for (const listener of unauthorizedListeners) listener();
      }

      throw new ApiError(response.status, pesan, kode, detail, false);
    }

    if (method !== 'GET') {
      clearApiCache();
    } else if (dedupeKey && !skipCache && cacheTtlMs > 0) {
      getResponseCache.set(dedupeKey, { expiresAt: Date.now() + cacheTtlMs, data: payload });
    }

    return payload as T;
  };

  const promise = execute().finally(() => {
    if (dedupeKey) {
      inFlightGetRequests.delete(dedupeKey);
    }
  });

  if (dedupeKey) {
    inFlightGetRequests.set(dedupeKey, promise);
  }

  return promise;
}
