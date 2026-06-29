import React from 'react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { StatusDot, type StatusTone } from '../ui/StatusDot';
import { cn } from '../../lib/cn';

export interface HealthCardProps {
  title: string;
  value?: React.ReactNode;
  detail?: string;
  tone?: StatusTone;
  icon?: React.ReactNode;
  className?: string;
}

function labelForTone(tone: StatusTone) {
  if (tone === 'success') return 'Healthy';
  if (tone === 'warning') return 'Warning';
  if (tone === 'danger') return 'Offline';
  if (tone === 'info') return 'Active';
  return 'Unknown';
}

export function HealthCard({ title, value = '—', detail, tone = 'muted', icon, className }: HealthCardProps) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
            <StatusDot tone={tone} pulse={tone === 'success'} />
            {title}
          </div>
          <div className="mt-3 truncate text-xl font-semibold text-slate-950 dark:text-white">{value}</div>
        </div>
        {icon ? <div className="rounded-2xl bg-slate-100 p-3 text-slate-600 dark:bg-slate-900 dark:text-slate-300">{icon}</div> : null}
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <Badge variant={tone === 'success' ? 'success' : tone === 'warning' ? 'warning' : tone === 'danger' ? 'danger' : 'muted'}>{labelForTone(tone)}</Badge>
        {detail ? <span className="truncate text-xs text-slate-500 dark:text-slate-400">{detail}</span> : null}
      </div>
    </Card>
  );
}
