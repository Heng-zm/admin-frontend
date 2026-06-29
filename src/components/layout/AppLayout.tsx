import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { MobileNav } from './MobileNav';
import { cn } from '../../lib/cn';

const SIDEBAR_KEY = 'bot-admin-sidebar-collapsed';

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(SIDEBAR_KEY) === 'true');
  const location = useLocation();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, String(collapsed));
  }, [collapsed]);

  const refreshPage = () => {
    window.dispatchEvent(new CustomEvent('manual-page-refresh'));
  };

  return (
    <div className="min-h-screen text-slate-950 dark:text-slate-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
      <div className={cn('min-h-screen transition-all duration-200 lg:pl-72', collapsed && 'lg:pl-20')}>
        <Topbar onRefresh={refreshPage} />
        <main key={location.pathname} className="safe-px safe-pb mx-auto w-full max-w-7xl px-4 pb-28 pt-5 sm:px-6 lg:pb-8">
          <Outlet />
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
