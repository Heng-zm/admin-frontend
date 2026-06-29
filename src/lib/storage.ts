export type ThemeMode = 'light' | 'dark' | 'system';
export type LanguageMode = 'en' | 'km';

export interface FrontendSettings {
  refreshIntervalMs: number;
  theme: ThemeMode;
  compactMode: boolean;
  language: LanguageMode;
}

const SETTINGS_KEY = 'bot-admin-frontend-settings';
const DEFAULT_SETTINGS: FrontendSettings = {
  refreshIntervalMs: 30_000,
  theme: 'system',
  compactMode: false,
  language: 'en',
};

function clampRefreshInterval(value: unknown) {
  const number = Number(value);
  if (!Number.isFinite(number)) return DEFAULT_SETTINGS.refreshIntervalMs;
  return Math.max(15_000, Math.min(300_000, number));
}

export function readSettings(): FrontendSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<FrontendSettings>;
    return {
      refreshIntervalMs: clampRefreshInterval(parsed.refreshIntervalMs),
      theme: parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : DEFAULT_SETTINGS.theme,
      compactMode: Boolean(parsed.compactMode),
      language: parsed.language === 'km' ? 'km' : 'en',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function applyFrontendPreferences(settings = readSettings()) {
  document.documentElement.lang = settings.language === 'km' ? 'km' : 'en';
  document.documentElement.classList.toggle('compact', settings.compactMode);
}

export function writeSettings(settings: FrontendSettings) {
  const safeSettings: FrontendSettings = {
    ...settings,
    refreshIntervalMs: clampRefreshInterval(settings.refreshIntervalMs),
  };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(safeSettings));
  } catch {
    // Ignore storage errors. The UI still updates for this session through events.
  }
  applyFrontendPreferences(safeSettings);
  window.dispatchEvent(new CustomEvent('frontend-settings-updated', { detail: safeSettings }));
}

export function subscribeSettings(callback: (settings: FrontendSettings) => void) {
  const handler = () => callback(readSettings());
  window.addEventListener('frontend-settings-updated', handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener('frontend-settings-updated', handler);
    window.removeEventListener('storage', handler);
  };
}

export const settingsDefaults = DEFAULT_SETTINGS;
