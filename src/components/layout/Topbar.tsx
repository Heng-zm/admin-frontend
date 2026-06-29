import { useEffect, useState } from 'react';
import { LogOut, Moon, RefreshCw, Sun, UserRound } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BackendStatus } from '../dashboard/BackendStatus';
import { Button } from '../ui/Button';
import { logout } from '../../lib/api';
import { toast } from '../ui/Toast';
import { useAuthStore } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { readSettings, subscribeSettings, type LanguageMode } from '../../lib/storage';
import { navItems } from './Sidebar';

function useLanguage() {
  const [language, setLanguage] = useState<LanguageMode>(() => readSettings().language);
  useEffect(() => subscribeSettings((settings) => setLanguage(settings.language)), []);
  return language;
}

function titleFromPath(pathname: string, language: LanguageMode) {
  const item = navItems.find((navItem) => navItem.href === pathname);
  if (!item) return language === 'km' ? 'ផ្ទាំងគ្រប់គ្រង' : 'Dashboard';
  return language === 'km' ? item.km : item.label;
}

export function Topbar({ onRefresh }: { onRefresh?: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, clear } = useAuthStore();
  const { theme, setTheme } = useTheme();
  const language = useLanguage();
  const title = titleFromPath(location.pathname, language);

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      clear();
      queryClient.clear();
      toast.success('Logged out');
      navigate('/login', { replace: true });
    },
  });

  const userLabel = String(user?.username ?? user?.name ?? user?.admin_id ?? user?.id ?? 'Admin');

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-slate-50/80 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/70">
      <div className="safe-px flex h-16 items-center justify-between gap-3 lg:px-6">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-slate-950 dark:text-white">{title}</h1>
          <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">Bot Admin Frontend</p>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <BackendStatus compact className="hidden sm:inline-flex" />
          <Button variant="ghost" size="icon" onClick={onRefresh} title="Refresh current page">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 md:flex">
            <UserRound className="h-4 w-4" />
            <span className="max-w-28 truncate">{userLabel}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => logoutMutation.mutate()} isLoading={logoutMutation.isPending}>
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
