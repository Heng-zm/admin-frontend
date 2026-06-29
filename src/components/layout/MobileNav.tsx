import { NavLink } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { navItems } from './Sidebar';

export function MobileNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/90 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90 lg:hidden">
      <div className="grid grid-cols-7 gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.href}
              to={item.href}
              end={item.href === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium transition',
                  isActive ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900',
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span className="max-w-full truncate">{item.label.split(' ')[0]}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
