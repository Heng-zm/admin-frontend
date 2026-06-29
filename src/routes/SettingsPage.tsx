import { useEffect, useState } from 'react';
import { Save, ServerCog } from 'lucide-react';
import { BackendStatus } from '../components/dashboard/BackendStatus';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { toast } from '../components/ui/Toast';
import { getActiveBaseUrl, getConfiguredBaseUrls } from '../lib/api';
import { readSettings, writeSettings, type FrontendSettings, type LanguageMode, type ThemeMode } from '../lib/storage';
import { useTheme } from '../hooks/useTheme';

export default function SettingsPage() {
  const [settings, setSettings] = useState<FrontendSettings>(() => readSettings());
  const [active, setActive] = useState(() => getActiveBaseUrl());
  const { setTheme } = useTheme();
  const urls = getConfiguredBaseUrls();
  const primary = urls[0] ?? 'Not configured';
  const secondary = urls[1] ?? 'Not configured';

  useEffect(() => {
    const handler = () => setActive(getActiveBaseUrl());
    window.addEventListener('backend-active-url-changed', handler);
    return () => window.removeEventListener('backend-active-url-changed', handler);
  }, []);

  const save = () => {
    writeSettings(settings);
    setTheme(settings.theme);
    document.documentElement.lang = settings.language === 'km' ? 'km' : 'en';
    toast.success('Settings saved', 'Frontend preferences were saved to localStorage.');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Settings</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Frontend-only preferences. No backend secrets are stored here.</p>
      </div>

      <BackendStatus />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>API server</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input label="Active API server" value={active} readOnly />
            <Input label="Primary backend URL" value={primary} readOnly />
            <Input label="Secondary backend URL" value={secondary} readOnly />
            <div className="rounded-xl border border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Update backend URLs in `.env`, then restart Vite. This avoids storing API infrastructure settings in localStorage.
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Display preferences</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Refresh interval</span>
              <select
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-800 dark:bg-slate-950"
                value={settings.refreshIntervalMs}
                onChange={(event) => setSettings({ ...settings, refreshIntervalMs: Number(event.target.value) })}
              >
                <option value={15000}>15 seconds</option>
                <option value={30000}>30 seconds</option>
                <option value={60000}>60 seconds</option>
                <option value={120000}>2 minutes</option>
              </select>
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Theme mode</span>
              <select
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-800 dark:bg-slate-950"
                value={settings.theme}
                onChange={(event) => setSettings({ ...settings, theme: event.target.value as ThemeMode })}
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Language</span>
              <select
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-800 dark:bg-slate-950"
                value={settings.language}
                onChange={(event) => setSettings({ ...settings, language: event.target.value as LanguageMode })}
              >
                <option value="en">English</option>
                <option value="km">Khmer / ខ្មែរ</option>
              </select>
            </label>

            <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div>
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Compact mode</span>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Reserved for tighter dashboard spacing.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.compactMode}
                onChange={(event) => setSettings({ ...settings, compactMode: event.target.checked })}
                className="h-5 w-5 rounded border-slate-300"
              />
            </label>

            <Button onClick={save} className="w-full">
              <Save className="h-4 w-4" />
              Save frontend settings
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-slate-100 p-3 text-slate-600 dark:bg-slate-900 dark:text-slate-300"><ServerCog className="h-5 w-5" /></div>
              <CardTitle>Backend default config</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <pre className="rounded-xl bg-slate-950 p-4 text-sm text-slate-100">BACKEND_ONLY=true{`\n`}WEB_ADMIN_FRONTEND_ENABLED=false</pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
