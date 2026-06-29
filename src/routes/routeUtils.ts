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

export function healthTone(value: unknown): StatusTone {
  const normalized = String(value ?? '').toLowerCase();
  if (value === true || ['ok', 'online', 'healthy', 'connected', 'running', 'ready', 'enabled', 'active', 'yes'].includes(normalized)) return 'success';
  if (['warn', 'warning', 'degraded', 'slow', 'partial'].includes(normalized)) return 'warning';
  if (value === false || ['fail', 'failed', 'error', 'offline', 'down', 'disabled', 'stopped', 'no'].includes(normalized)) return 'danger';
  return 'muted';
}

export function normalizeList(data: unknown, preferredKeys: string[] = ['items', 'data', 'results', 'logs', 'errors', 'jobs']): ApiObject[] {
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

export function chartSeries(data: unknown, keys: string[]): ApiObject[] {
  for (const key of keys) {
    const value = readPath(data, [key]);
    if (Array.isArray(value)) return value.filter((item) => item && typeof item === 'object') as ApiObject[];
  }
  return [];
}
