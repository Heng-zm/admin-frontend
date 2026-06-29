import { useEffect, useState } from 'react';
import { readSettings, subscribeSettings, writeSettings, type ThemeMode } from '../lib/storage';

function applyTheme(theme: ThemeMode) {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldDark = theme === 'dark' || (theme === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', shouldDark);
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeMode>(() => readSettings().theme);

  useEffect(() => {
    applyTheme(theme);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme(readSettings().theme);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [theme]);

  useEffect(() => subscribeSettings((settings) => setThemeState(settings.theme)), []);

  const setTheme = (nextTheme: ThemeMode) => {
    const settings = readSettings();
    writeSettings({ ...settings, theme: nextTheme });
    setThemeState(nextTheme);
    applyTheme(nextTheme);
  };

  return { theme, setTheme };
}
