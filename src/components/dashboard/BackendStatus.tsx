import { Server } from 'lucide-react';
import { useBackendHealth } from '../../hooks/useBackendHealth';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { StatusDot } from '../ui/StatusDot';
import { cn } from '../../lib/cn';

export function BackendStatus({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { data, isLoading, refetch, isFetching } = useBackendHealth();
  const active = data?.activeBaseUrl ?? 'Not configured';

  if (compact) {
    const activeServer = data?.servers.find((server) => server.url === active);
    return (
      <button
        type="button"
        onClick={() => refetch()}
        className={cn('inline-flex max-w-[320px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900', className)}
        title={active}
      >
        <StatusDot tone={activeServer?.online ? 'success' : data?.allOffline ? 'danger' : 'warning'} pulse={isFetching} />
        <span className="truncate">{isLoading ? 'Checking backend...' : active}</span>
      </button>
    );
  }

  return (
    <Card className={cn('p-5', className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-slate-100 p-2 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
            <Server className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Backend status</p>
            <p className="max-w-sm truncate text-xs text-slate-500 dark:text-slate-400">Active: {active}</p>
          </div>
        </div>
        <Badge variant={data?.allOffline ? 'danger' : 'success'}>{data?.allOffline ? 'Unavailable' : 'Connected'}</Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {(data?.servers ?? []).map((server) => (
          <div key={server.url} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusDot tone={server.online ? 'success' : 'danger'} />
                <span className="text-sm font-medium capitalize text-slate-700 dark:text-slate-200">{server.role}</span>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">{server.latencyMs ? `${server.latencyMs}ms` : '—'}</span>
            </div>
            <p className="mt-2 truncate text-xs text-slate-500 dark:text-slate-400" title={server.url}>{server.url}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
