import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, ListChecks, Radio, Server, Users, Volume2 } from 'lucide-react';
import { RefreshControl } from '../components/dashboard/RefreshControl';
import { MetricCard } from '../components/dashboard/MetricCard';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { CardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { getLive } from '../lib/api';
import { formatDateTime } from '../lib/dates';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { display, normalizeList, readPath } from './routeUtils';

export default function LiveMonitorPage() {
  const auto = useAutoRefresh();
  const query = useQuery({ queryKey: ['admin', 'live'], queryFn: getLive, refetchInterval: auto.refetchInterval });

  useEffect(() => {
    const refresh = () => query.refetch();
    window.addEventListener('manual-page-refresh', refresh);
    return () => window.removeEventListener('manual-page-refresh', refresh);
  }, [query]);

  if (query.isLoading) {
    return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 6 }).map((_, index) => <CardSkeleton key={index} />)}</div>;
  }

  if (query.isError) {
    return <EmptyState title="Live monitor unavailable" description={query.error instanceof Error ? query.error.message : 'Could not load live monitor data.'} action={<Button onClick={() => query.refetch()}>Retry</Button>} />;
  }

  const data = query.data;
  const events = normalizeList(readPath(data, ['events', 'recent_events', 'logs'], []));

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Live Monitor</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Real-time bot activity with safe auto-refresh.</p>
        </div>
        <RefreshControl isFetching={query.isFetching} onRefresh={() => query.refetch()} paused={auto.paused} onTogglePause={() => auto.setPaused(!auto.paused)} showPause />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Active users" value={display(readPath(data, ['active_users', 'users.active', 'metrics.active_users'], 0))} icon={<Users className="h-5 w-5" />} />
        <MetricCard title="Queue status" value={display(readPath(data, ['queue.status', 'queue_status', 'queue.length', 'queue_size'], 0))} icon={<ListChecks className="h-5 w-5" />} />
        <MetricCard title="TTS activity" value={display(readPath(data, ['tts.active', 'tts_activity', 'active_tts', 'tts.current'], 0))} icon={<Volume2 className="h-5 w-5" />} />
        <MetricCard title="Server status" value={display(readPath(data, ['server.status', 'status'], '—'))} icon={<Server className="h-5 w-5" />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle>Recent events</CardTitle>
          </CardHeader>
          <CardContent>
            {events.length === 0 ? (
              <EmptyState title="No recent events" description="The backend returned no event list yet." />
            ) : (
              <div className="space-y-3">
                {events.slice(0, 30).map((event, index) => (
                  <div key={index} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                      <p className="font-medium text-slate-900 dark:text-white">{display(event.title ?? event.event ?? event.message ?? event.type, 'Event')}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{formatDateTime((event.timestamp ?? event.created_at ?? event.time) as string | number | Date | null | undefined)}</p>
                    </div>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{display(event.detail ?? event.description ?? event.text, 'No detail')}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Live payload</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl bg-slate-950 p-4 text-xs text-slate-100">
              <pre className="mono-scroll max-h-[420px] overflow-auto whitespace-pre-wrap break-words">{JSON.stringify(data, null, 2)}</pre>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
