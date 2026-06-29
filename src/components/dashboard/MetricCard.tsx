import React from 'react';
import { TrendingUp } from 'lucide-react';
import { Card } from '../ui/Card';
import { cn } from '../../lib/cn';

interface MetricCardProps {
  title: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  subtitle?: string;
  trend?: string;
  className?: string;
}

export function MetricCard({ title, value, icon, subtitle, trend, className }: MetricCardProps) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <div className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">{value}</div>
        </div>
        <div className="rounded-2xl bg-slate-100 p-3 text-slate-600 dark:bg-slate-900 dark:text-slate-300">{icon ?? <TrendingUp className="h-5 w-5" />}</div>
      </div>
      {subtitle || trend ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          {trend ? <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-900">{trend}</span> : null}
          {subtitle ? <span>{subtitle}</span> : null}
        </div>
      ) : null}
    </Card>
  );
}
