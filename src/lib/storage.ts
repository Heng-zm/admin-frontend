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

export function readSettings(): FrontendSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<FrontendSettings>;
    return {
      refreshIntervalMs: typeof parsed.refreshIntervalMs === 'number' ? parsed.refreshIntervalMs : DEFAULT_SETTINGS.refreshIntervalMs,
      theme: parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : DEFAULT_SETTINGS.theme,
      compactMode: Boolean(parsed.compactMode),
      language: parsed.language === 'km' ? 'km' : 'en',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function writeSettings(settings: FrontendSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  window.dispatchEvent(new CustomEvent('frontend-settings-updated', { detail: settings }));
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
