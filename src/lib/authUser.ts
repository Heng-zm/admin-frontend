import type { ApiObject, AuthMeResponse, AuthUser, LoginResponse } from '../types/api';

function isObject(value: unknown): value is ApiObject {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function pickStringOrNumber(record: ApiObject, keys: string[]): string | number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' || typeof value === 'number') return value;
  }
  return undefined;
}

export function extractAuthUser(response: AuthMeResponse | LoginResponse | unknown): AuthUser | null {
  if (!isObject(response)) return null;

  const explicit = response.user ?? response.admin;
  if (isObject(explicit)) return explicit as AuthUser;

  const adminId = pickStringOrNumber(response, ['admin_id', 'id', 'adminId', 'user_id']);
  const username = pickStringOrNumber(response, ['username', 'admin_username', 'name']);
  const role = pickStringOrNumber(response, ['role']);

  if (adminId !== undefined || username !== undefined) {
    return {
      id: adminId,
      admin_id: adminId,
      username: username !== undefined ? String(username) : undefined,
      name: username !== undefined ? String(username) : undefined,
      role: role !== undefined ? String(role) : 'admin',
    };
  }

  return null;
}

export function authSucceeded(response: AuthMeResponse | LoginResponse | unknown): boolean {
  if (!isObject(response)) return false;
  const explicit = response.authenticated ?? response.ok ?? response.success;
  if (typeof explicit === 'boolean') return explicit;
  return Boolean(extractAuthUser(response));
}
