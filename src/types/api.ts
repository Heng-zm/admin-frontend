export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type ApiObject = Record<string, unknown>;

export interface AuthUser extends ApiObject {
  id?: string | number;
  admin_id?: string | number;
  username?: string;
  name?: string;
  role?: string;
}

export interface AuthMeResponse extends ApiObject {
  authenticated?: boolean;
  ok?: boolean;
  user?: AuthUser | null;
  admin?: AuthUser | null;
}

export interface LoginResponse extends ApiObject {
  ok?: boolean;
  success?: boolean;
  message?: string;
  user?: AuthUser | null;
  admin?: AuthUser | null;
}

export interface HealthCheckResult {
  url: string;
  role: 'primary' | 'secondary' | 'fallback';
  online: boolean;
  latencyMs?: number;
  checkedAt: string;
  error?: string;
}

export interface BackendHealthSummary {
  activeBaseUrl: string;
  servers: HealthCheckResult[];
  allOffline: boolean;
}

export type StatusResponse = ApiObject;
export type LiveResponse = ApiObject;
export type PerformanceResponse = ApiObject;
export type ErrorsResponse = ApiObject | ApiObject[];
export type BroadcastJobsResponse = ApiObject | ApiObject[];
export type BootstrapResponse = ApiObject;
