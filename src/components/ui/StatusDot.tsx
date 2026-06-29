import { cn } from '../../lib/cn';

export type StatusTone = 'success' | 'warning' | 'danger' | 'muted' | 'info';

const tones: Record<StatusTone, string> = {
  success: 'bg-emerald-500 shadow-emerald-500/40',
  warning: 'bg-amber-500 shadow-amber-500/40',
  danger: 'bg-red-500 shadow-red-500/40',
  muted: 'bg-slate-400 shadow-slate-400/30',
  info: 'bg-blue-500 shadow-blue-500/40',
};

export function StatusDot({ tone = 'muted', pulse = false, className }: { tone?: StatusTone; pulse?: boolean; className?: string }) {
  return <span className={cn('inline-block h-2.5 w-2.5 rounded-full shadow-lg', tones[tone], pulse && 'animate-pulse', className)} />;
}
