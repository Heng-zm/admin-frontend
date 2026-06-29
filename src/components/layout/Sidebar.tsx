import { BarChart3, Bug, Gauge, LayoutDashboard, Megaphone, Radio, Settings, FileText, ChevronLeft, ChevronRight, TerminalSquare, Stethoscope } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { readSettings, subscribeSettings, type LanguageMode } from '../../lib/storage';
import { useEffect, useState } from 'react';

export const navItems = [
  { href: '/', label: 'Dashboard', km: 'ផ្ទាំងគ្រប់គ្រង', icon: LayoutDashboard },
  { href: '/live', label: 'Live Monitor', km: 'តាមដានផ្ទាល់', icon: Radio },
  { href: '/performance', label: 'Performance', km: 'ប្រសិទ្ធភាព', icon: BarChart3 },
  { href: '/errors', label: 'Errors', km: 'កំហុស', icon: Bug },
  { href: '/broadcast', label: 'Broadcast', km: 'ផ្សព្វផ្សាយ', icon: Megaphone },
  { href: '/reports', label: 'Reports', km: 'របាយការណ៍', icon: FileText },
  { href: '/api-explorer', label: 'API Explorer', km: 'សាកល្បង API', icon: TerminalSquare },
  { href: '/diagnostics', label: 'Diagnostics', km: 'ពិនិត្យប្រព័ន្ធ', icon: Stethoscope },
  { href: '/settings', label: 'Settings', km: 'ការកំណត់', icon: Settings },
];

function useLanguage() {
  const [language, setLanguage] = useState<LanguageMode>(() => readSettings().language);
  useEffect(() => subscribeSettings((settings) => setLanguage(settings.language)), []);
  return language;
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const language = useLanguage();
  return (
    <aside className={cn('fixed inset-y-0 left-0 z-30 hidden border-r border-slate-200 bg-white/85 backdrop-blur-xl transition-all duration-200 dark:border-slate-800 dark:bg-slate-950/85 lg:block', collapsed ? 'w-20' : 'w-72')}>
      <div className="flex h-full flex-col px-3 py-4">
        <div className={cn('flex items-center gap-3 px-3 py-2', collapsed && 'justify-center px-0')}>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-white dark:bg-white dark:text-slate-950">
            <Gauge className="h-5 w-5" />
          </div>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">Bot Admin</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">Separated frontend</p>
            </div>
          ) : null}
        </div>

        <nav className="mt-6 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const text = language === 'km' ? item.km : item.label;
            return (
              <NavLink
                key={item.href}
                to={item.href}
                end={item.href === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                    isActive
                      ? 'bg-slate-950 text-white shadow-soft dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white',
                    collapsed && 'justify-center px-0',
                  )
                }
                title={text}
              >
                <Icon className="h-5 w-5 flex-none" />
                {!collapsed ? <span className="truncate">{text}</span> : null}
              </NavLink>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onToggle}
          className="mt-auto flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          {!collapsed ? 'Collapse' : null}
        </button>
      </div>
    </aside>
  );
}
