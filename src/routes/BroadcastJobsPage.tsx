import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Megaphone } from 'lucide-react';
import { RefreshControl } from '../components/dashboard/RefreshControl';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/Skeleton';
import { getBroadcastJobs } from '../lib/api';
import { formatDateTime } from '../lib/dates';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { display, normalizeList, toNumber } from './routeUtils';

function badgeVariant(status: unknown) {
  const text = String(status ?? '').toLowerCase();
  if (text.includes('complete') || text.includes('success')) return 'success' as const;
  if (text.includes('run') || text.includes('progress')) return 'info' as const;
  if (text.includes('fail') || text.includes('error')) return 'danger' as const;
  if (text.includes('pending') || text.includes('queue')) return 'warning' as const;
  return 'muted' as const;
}

export default function BroadcastJobsPage() {
  const auto = useAutoRefresh();
  const query = useQuery({ queryKey: ['admin', 'broadcast-jobs'], queryFn: getBroadcastJobs, refetchInterval: auto.refetchInterval });

  useEffect(() => {
    const refresh = () => query.refetch();
    window.addEventListener('manual-page-refresh', refresh);
    return () => window.removeEventListener('manual-page-refresh', refresh);
  }, [query]);

  if (query.isLoading) return <div className="space-y-4">{Array.from({ length: 4 }).map((_, index) => <CardSkeleton key={index} />)}</div>;
  if (query.isError) return <EmptyState title="Broadcast jobs unavailable" description={query.error instanceof Error ? query.error.message : 'Could not load broadcast jobs.'} action={<Button onClick={() => query.refetch()}>Retry</Button>} />;

  const jobs = normalizeList(query.data, ['jobs', 'items', 'data', 'results', 'broadcast_jobs', 'recent_jobs']);
  const hasLegacyRows = Boolean(query.data && typeof query.data === 'object' && !Array.isArray(query.data) && typeof (query.data as Record<string, unknown>).rows_html === 'string');

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Broadcast Jobs</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Responsive job table with progress and status badges.</p>
        </div>
        <RefreshControl isFetching={query.isFetching} onRefresh={() => query.refetch()} paused={auto.paused} onTogglePause={() => auto.setPaused(!auto.paused)} showPause />
      </div>

      <Card>
        <CardHeader><CardTitle>Jobs</CardTitle></CardHeader>
        <CardContent>
          {jobs.length === 0 ? (
            hasLegacyRows ? (
              <EmptyState title="Legacy broadcast rows returned" description="The backend returned HTML table rows instead of structured JSON. For security, this separated frontend does not render backend HTML. Update backend /admin/broadcast/jobs.json to return jobs: [] for full table support." icon={<Megaphone className="h-6 w-6" />} />
            ) : (
              <EmptyState title="No broadcast jobs" description="The backend returned no scheduled or completed jobs." icon={<Megaphone className="h-6 w-6" />} />
            )
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="px-3 py-3 font-medium">Job</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 font-medium">Created</th>
                    <th className="px-3 py-3 font-medium">Progress</th>
                    <th className="px-3 py-3 font-medium">Success</th>
                    <th className="px-3 py-3 font-medium">Failed</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job, index) => {
                    const total = toNumber(job.total ?? job.target_count ?? job.count, 0);
                    const sent = toNumber(job.success ?? job.success_count ?? job.sent, 0);
                    const failed = toNumber(job.failed ?? job.fail_count ?? job.errors, 0);
                    const progress = toNumber(job.progress ?? (total > 0 ? ((sent + failed) / total) * 100 : 0), 0);
                    const status = job.status ?? 'pending';
                    return (
                      <tr key={String(job.id ?? index)} className="border-b border-slate-100 last:border-0 dark:border-slate-900">
                        <td className="px-3 py-4">
                          <div className="font-medium text-slate-900 dark:text-white">{display(job.title ?? job.name ?? job.id, `Job ${index + 1}`)}</div>
                          <div className="mt-1 max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">{display(job.message ?? job.description ?? job.audience, '—')}</div>
                        </td>
                        <td className="px-3 py-4"><Badge variant={badgeVariant(status)}>{display(status)}</Badge></td>
                        <td className="px-3 py-4 text-slate-600 dark:text-slate-300">{formatDateTime((job.created_at ?? job.created ?? job.time) as string | number | Date | null | undefined)}</td>
                        <td className="px-3 py-4">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div className="h-full rounded-full bg-slate-900 dark:bg-white" style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
                            </div>
                            <span className="text-xs text-slate-500 dark:text-slate-400">{Math.round(progress)}%</span>
                          </div>
                        </td>
                        <td className="px-3 py-4 text-slate-600 dark:text-slate-300">{sent.toLocaleString()}</td>
                        <td className="px-3 py-4 text-slate-600 dark:text-slate-300">{failed.toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
