import type { ApiObject } from '../types/api';
import type { StatusTone } from '../components/ui/StatusDot';

export function asRecord(value: unknown): ApiObject {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as ApiObject) : {};
}

export function readPath(data: unknown, paths: string[], fallback: unknown = undefined): unknown {
  const root = asRecord(data);
  for (const path of paths) {
    const parts = path.split('.');
    let current: unknown = root;
    for (const part of parts) {
      if (!current || typeof current !== 'object') {
        current = undefined;
        break;
      }
      current = (current as ApiObject)[part];
    }
    if (current !== undefined && current !== null && current !== '') return current;
  }
  return fallback;
}

export function readFirst(data: unknown, paths: string[], fallback: unknown = undefined): unknown {
  return readPath(data, paths, fallback);
}

export function display(value: unknown, fallback = '—'): string {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return Number.isFinite(value) ? value.toLocaleString() : fallback;
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return fallback;
  }
}

export function compactDisplay(value: unknown, fallback = '—'): string {
  const text = display(value, fallback);
  return text.length > 120 ? `${text.slice(0, 117)}...` : text;
}

export function boolValue(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value !== 0 : null;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (!normalized) return null;
    if (['1', 'true', 'yes', 'y', 'on', 'ok', 'online', 'healthy', 'connected', 'running', 'ready', 'enabled', 'active', 'success'].includes(normalized)) return true;
    if (['0', 'false', 'no', 'n', 'off', 'fail', 'failed', 'error', 'offline', 'down', 'disabled', 'stopped', 'not_ready', 'unhealthy', 'disconnected'].includes(normalized)) return false;
  }
  return null;
}

export function boolLabel(value: unknown, trueLabel = 'Connected', falseLabel = 'Offline', fallback = 'Unknown'): string {
  const resolved = boolValue(value);
  if (resolved === true) return trueLabel;
  if (resolved === false) return falseLabel;
  return typeof value === 'string' && value.trim() ? value : fallback;
}

export function boolTone(value: unknown, unknownTone: StatusTone = 'muted'): StatusTone {
  const resolved = boolValue(value);
  if (resolved === true) return 'success';
  if (resolved === false) return 'danger';
  return unknownTone;
}

export function healthTone(value: unknown): StatusTone {
  const bool = boolValue(value);
  if (bool === true) return 'success';
  if (bool === false) return 'danger';
  const normalized = String(value ?? '').toLowerCase();
  if (['warn', 'warning', 'degraded', 'slow', 'partial'].includes(normalized)) return 'warning';
  return 'muted';
}

export function normalizeList(data: unknown, preferredKeys: string[] = ['items', 'data', 'results', 'logs', 'errors', 'jobs', 'groups']): ApiObject[] {
  if (Array.isArray(data)) return data.filter((item) => item && typeof item === 'object') as ApiObject[];
  const record = asRecord(data);
  for (const key of preferredKeys) {
    const value = record[key];
    if (Array.isArray(value)) return value.filter((item) => item && typeof item === 'object') as ApiObject[];
  }
  return [];
}

export function toNumber(value: unknown, fallback = 0): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function formatCount(value: unknown, fallback = 0): string {
  return toNumber(value, fallback).toLocaleString();
}

export function chartSeries(data: unknown, keys: string[]): ApiObject[] {
  for (const key of keys) {
    const value = readPath(data, [key]);
    if (Array.isArray(value)) return value.filter((item) => item && typeof item === 'object') as ApiObject[];
  }
  return [];
}

export function unwrapPayload<T extends ApiObject = ApiObject>(data: unknown, key: string): T {
  const record = asRecord(data);
  const nested = record[key];
  return Object.keys(asRecord(nested)).length > 0 ? (asRecord(nested) as T) : (record as T);
}
