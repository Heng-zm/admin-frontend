import type {
  AuthMeResponse,
  BackendHealthSummary,
  BootstrapResponse,
  BroadcastJobsResponse,
  ErrorsResponse,
  HealthCheckResult,
  LiveResponse,
  LoginResponse,
  PerformanceResponse,
  StatusResponse,
} from '../types/api';

const DEFAULT_TIMEOUT_MS = 10_000;
const ACTIVE_SERVER_KEY = 'bot-admin-active-backend-session';

let activeBaseUrl = getInitialActiveBaseUrl();

export class ApiError extends Error {
  status: number;
  data?: unknown;
  url?: string;

  constructor(message: string, status = 0, data?: unknown, url?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.url = url;
  }
}

function normalizeUrl(url: string) {
  return url.trim().replace(/\/+$/, '');
}

export function getConfiguredBaseUrls(): string[] {
  const list = import.meta.env.VITE_API_BASE_URLS
    ?.split(',')
    .map(normalizeUrl)
    .filter(Boolean);

  const explicit = [import.meta.env.VITE_API_BASE_URL, import.meta.env.VITE_API_BASE_URL_SECONDARY]
    .filter((value): value is string => Boolean(value))
    .map(normalizeUrl)
    .filter(Boolean);

  const urls = [...(list ?? []), ...explicit];
  return Array.from(new Set(urls));
}

function getInitialActiveBaseUrl() {
  const urls = getConfiguredBaseUrls();
  try {
    const saved = sessionStorage.getItem(ACTIVE_SERVER_KEY);
    if (saved && urls.includes(saved)) return saved;
  } catch {
    // Ignore storage errors.
  }
  return urls[0] ?? '';
}

export function getActiveBaseUrl() {
  if (!activeBaseUrl) activeBaseUrl = getInitialActiveBaseUrl();
  return activeBaseUrl;
}

function setActiveBaseUrl(url: string) {
  activeBaseUrl = url;
  try {
    sessionStorage.setItem(ACTIVE_SERVER_KEY, url);
  } catch {
    // Session storage can be blocked in strict browser privacy modes.
  }
  window.dispatchEvent(new CustomEvent('backend-active-url-changed', { detail: url }));
}

function orderedBaseUrls() {
  const urls = getConfiguredBaseUrls();
  const active = getActiveBaseUrl();
  return [...(active ? [active] : []), ...urls.filter((url) => url !== active)];
}

function joinUrl(baseUrl: string, path: string) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${cleanPath}`;
}

function shouldTryNextServer(status: number) {
  return status === 502 || status === 503 || status === 504;
}

function isLikelyJson(response: Response) {
  return response.headers.get('content-type')?.toLowerCase().includes('application/json') ?? false;
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError';
}

function normalizeNetworkError(error: unknown, baseUrl: string) {
  if (isAbortError(error)) return new ApiError(`Request timed out while connecting to ${baseUrl}.`, 0, null, baseUrl);
  if (error instanceof TypeError) return new ApiError(`Network error while connecting to ${baseUrl}.`, 0, null, baseUrl);
  return error;
}

async function parseResponse(response: Response) {
  if (response.status === 204) return null;
  if (isLikelyJson(response)) return response.json();
  return response.text();
}

function buildHeaders(options: RequestInit): HeadersInit {
  const headers = new Headers(options.headers);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json, text/plain, */*');
  const hasBody = options.body !== undefined && options.body !== null;
  if (hasBody && !(options.body instanceof FormData) && !(options.body instanceof Blob) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return headers;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController();
  const id = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, credentials: 'include' });
  } finally {
    window.clearTimeout(id);
  }
}

export interface ApiFetchOptions extends RequestInit {
  timeoutMs?: number;
  skipAuthRedirect?: boolean;
}

export async function apiFetch<T = unknown>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const bases = orderedBaseUrls();
  if (bases.length === 0) throw new ApiError('No backend API URL is configured.', 0);

  let lastError: unknown;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  for (const baseUrl of bases) {
    const url = joinUrl(baseUrl, path);
    try {
      const response = await fetchWithTimeout(
        url,
        {
          ...options,
          headers: buildHeaders(options),
        },
        timeoutMs,
      );

      if (response.ok) {
        setActiveBaseUrl(baseUrl);
        return (await parseResponse(response)) as T;
      }

      const data = await parseResponse(response).catch(() => null);
      const message = extractErrorMessage(data) || response.statusText || `Request failed with status ${response.status}`;

      if (response.status === 401 && !options.skipAuthRedirect) {
        window.dispatchEvent(new CustomEvent('api:unauthorized'));
      }

      if (shouldTryNextServer(response.status)) {
        lastError = new ApiError(message, response.status, data, url);
        continue;
      }

      throw new ApiError(message, response.status, data, url);
    } catch (error) {
      const normalized = normalizeNetworkError(error, baseUrl);
      if (normalized instanceof ApiError && !shouldTryNextServer(normalized.status) && normalized.status !== 0) throw normalized;
      lastError = normalized;
      continue;
    }
  }

  const message = lastError instanceof Error ? lastError.message : 'All backend servers are unavailable.';
  window.dispatchEvent(new CustomEvent('api:backend-unavailable'));
  throw new ApiError(message || 'All backend servers are unavailable.', 0);
}

function extractErrorMessage(data: unknown): string | null {
  if (!data) return null;
  if (typeof data === 'string') return data.slice(0, 240);
  if (typeof data === 'object') {
    const record = data as Record<string, unknown>;
    const value = record.detail ?? record.message ?? record.error;
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.map((item) => String(item)).join(', ');
  }
  return null;
}

async function tryLoginPayload(payload: Record<string, unknown>) {
  return apiFetch<LoginResponse>('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuthRedirect: true,
  });
}

export async function login(identifier: string, secret: string): Promise<LoginResponse> {
  const payloads = [
    { admin_id: identifier, password: secret },
    { username: identifier, password: secret },
    { admin: identifier, password: secret },
    { admin_id: identifier, token: secret },
    { username: identifier, token: secret },
    { identifier, secret_token: secret },
  ];

  let lastError: unknown;
  for (const payload of payloads) {
    try {
      return await tryLoginPayload(payload);
    } catch (error) {
      lastError = error;
      if (error instanceof ApiError && error.status === 401) throw error;
    }
  }
  throw lastError instanceof Error ? lastError : new ApiError('Login failed.', 400);
}

export function logout() {
  return apiFetch<{ ok?: boolean }>('/api/admin/auth/logout', { method: 'POST' });
}

export function getMe() {
  return apiFetch<AuthMeResponse>('/api/admin/auth/me', { skipAuthRedirect: true });
}

export function getBootstrap() {
  return apiFetch<BootstrapResponse>('/api/admin/bootstrap');
}

export async function getReady() {
  try {
    return await apiFetch('/readyz', { timeoutMs: 5_000, skipAuthRedirect: true });
  } catch {
    return apiFetch('/ping', { timeoutMs: 5_000, skipAuthRedirect: true });
  }
}

export function getStatus() {
  return apiFetch<StatusResponse>('/admin/status.json');
}

export function getLive() {
  return apiFetch<LiveResponse>('/admin/live.json');
}

export function getPerformance() {
  return apiFetch<PerformanceResponse>('/admin/performance.json');
}

export function getErrors() {
  return apiFetch<ErrorsResponse>('/admin/errors.json');
}

export function getBroadcastJobs() {
  return apiFetch<BroadcastJobsResponse>('/admin/broadcast/jobs.json');
}

export async function downloadReportPdf(): Promise<Blob> {
  const bases = orderedBaseUrls();
  let lastError: unknown;
  for (const baseUrl of bases) {
    const url = joinUrl(baseUrl, '/admin/report.pdf');
    try {
      const response = await fetchWithTimeout(url, { method: 'GET' }, DEFAULT_TIMEOUT_MS);
      if (response.ok) {
        setActiveBaseUrl(baseUrl);
        return response.blob();
      }
      if (response.status === 401) window.dispatchEvent(new CustomEvent('api:unauthorized'));
      if (shouldTryNextServer(response.status)) {
        lastError = new ApiError(response.statusText, response.status, null, url);
        continue;
      }
      throw new ApiError(response.statusText || 'PDF download failed.', response.status, null, url);
    } catch (error) {
      const normalized = normalizeNetworkError(error, baseUrl);
      if (normalized instanceof ApiError && !shouldTryNextServer(normalized.status) && normalized.status !== 0) throw normalized;
      lastError = normalized;
    }
  }
  window.dispatchEvent(new CustomEvent('api:backend-unavailable'));
  throw lastError instanceof Error ? lastError : new ApiError('PDF download failed.', 0);
}

export async function checkBackendHealth(): Promise<BackendHealthSummary> {
  const urls = getConfiguredBaseUrls();
  const results: HealthCheckResult[] = [];

  for (let index = 0; index < urls.length; index += 1) {
    const baseUrl = urls[index];
    const role: HealthCheckResult['role'] = index === 0 ? 'primary' : index === 1 ? 'secondary' : 'fallback';
    const started = performance.now();
    try {
      const response = await fetchWithTimeout(joinUrl(baseUrl, '/readyz'), { method: 'GET' }, 4_000).catch(() =>
        fetchWithTimeout(joinUrl(baseUrl, '/ping'), { method: 'GET' }, 4_000),
      );
      const latencyMs = Math.round(performance.now() - started);
      const online = response.ok;
      results.push({ url: baseUrl, role, online, latencyMs, checkedAt: new Date().toISOString(), error: online ? undefined : response.statusText });
      if (online && !getActiveBaseUrl()) setActiveBaseUrl(baseUrl);
    } catch (error) {
      results.push({
        url: baseUrl,
        role,
        online: false,
        checkedAt: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Health check failed',
      });
    }
  }

  const current = getActiveBaseUrl();
  const activeIsOffline = current && results.some((result) => result.url === current && !result.online);
  const firstOnline = results.find((result) => result.online);
  if ((activeIsOffline || !current) && firstOnline) setActiveBaseUrl(firstOnline.url);

  return {
    activeBaseUrl: getActiveBaseUrl() || firstOnline?.url || urls[0] || '',
    servers: results,
    allOffline: results.length === 0 || results.every((result) => !result.online),
  };
}
