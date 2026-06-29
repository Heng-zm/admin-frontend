import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, AlertTriangle, CalendarClock, ListChecks, Radio, Server, Users, Volume2 } from 'lucide-react';
import { RefreshControl } from '../components/dashboard/RefreshControl';
import { MetricCard } from '../components/dashboard/MetricCard';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { CardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { getLive } from '../lib/api';
import { formatDateTime } from '../lib/dates';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { asRecord, boolLabel, display, formatCount, normalizeList, readPath, unwrapPayload } from './routeUtils';

function eventTitle(event: Record<string, unknown>, fallback: string) {
  return display(event.title ?? event.event ?? event.message ?? event.type ?? event.source ?? event.category, fallback);
}

export default function LiveMonitorPage() {
  const auto = useAutoRefresh();
  const query = useQuery({ queryKey: ['admin', 'live'], queryFn: getLive, refetchInterval: auto.refetchInterval });

  useEffect(() => {
    const refresh = () => query.refetch();
    window.addEventListener('manual-page-refresh', refresh);
    return () => window.removeEventListener('manual-page-refresh', refresh);
  }, [query]);

  if (query.isLoading) {
    return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, index) => <CardSkeleton key={index} />)}</div>;
  }

  if (query.isError) {
    return <EmptyState title="Live monitor unavailable" description={query.error instanceof Error ? query.error.message : 'Could not load live monitor data.'} action={<Button onClick={() => query.refetch()}>Retry</Button>} />;
  }

  const data = query.data;
  const payload = unwrapPayload(data, 'live');
  const counts = asRecord(readPath(payload, ['counts'], {}));
  const metrics = asRecord(readPath(payload, ['metrics'], {}));
  const performance = unwrapPayload(readPath(payload, ['performance'], {}), 'performance');
  const ttsInUse = readPath(payload, ['performance.semaphores.tts.in_use', 'semaphores.tts.in_use', 'tts.active', 'tts_activity', 'active_tts'], readPath(performance, ['semaphores.tts.in_use'], 0));
  const activeRequests = readPath(payload, ['performance.web.active_requests', 'web.active_requests', 'active_requests'], readPath(performance, ['web.active_requests'], 0));
  const jobs = normalizeList(payload, ['broadcast_jobs', 'jobs', 'recent_jobs']);
  const schedules = normalizeList(payload, ['schedules', 'recent_schedules']);
  const errors = normalizeList(payload, ['recent_errors', 'errors', 'groups']);
  const events = normalizeList(payload, ['events', 'recent_events', 'logs']);
  const combinedEvents = events.length ? events : [...errors, ...jobs, ...schedules];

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
        <MetricCard title="Users" value={formatCount(readPath(counts, ['users', 'total_users'], 0))} subtitle={`Blocked: ${formatCount(readPath(counts, ['blocked', 'blocked_users'], 0))}`} icon={<Users className="h-5 w-5" />} />
        <MetricCard title="Queue status" value={`${formatCount(readPath(counts, ['pending'], 0))} pending`} subtitle={`Sending ${formatCount(readPath(counts, ['sending'], 0))} · Failed ${formatCount(readPath(counts, ['failed'], 0))}`} icon={<ListChecks className="h-5 w-5" />} />
        <MetricCard title="TTS activity" value={display(ttsInUse, '0')} subtitle={`Generated: ${display(readPath(metrics, ['tts_generated', 'tts_success', 'tts_done'], 0))}`} icon={<Volume2 className="h-5 w-5" />} />
        <MetricCard title="Server status" value={boolLabel(readPath(payload, ['ok'], null), 'Live', 'Error', 'Unknown')} subtitle={display(readPath(payload, ['timezone_label', 'local_time'], '—'))} icon={<Server className="h-5 w-5" />} />
        <MetricCard title="Active requests" value={display(activeRequests, '0')} icon={<Activity className="h-5 w-5" />} />
        <MetricCard title="Schedules" value={formatCount(readPath(counts, ['schedules'], 0))} icon={<CalendarClock className="h-5 w-5" />} />
        <MetricCard title="API keys" value={formatCount(readPath(counts, ['api_keys'], 0))} icon={<Radio className="h-5 w-5" />} />
        <MetricCard title="Error groups" value={formatCount(readPath(payload, ['events'], errors.length))} icon={<AlertTriangle className="h-5 w-5" />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            {combinedEvents.length === 0 ? (
              <EmptyState title="No structured recent activity" description="The backend returned counts/metrics, but no event list. Use the raw payload panel to inspect exact keys." />
            ) : (
              <div className="space-y-3">
                {combinedEvents.slice(0, 30).map((event, index) => {
                  const kind = display(event.level ?? event.status ?? event.kind ?? event.category, 'info');
                  const timestamp = event.timestamp ?? event.created_at ?? event.time ?? event.ts ?? event.broadcast_at;
                  return (
                    <div key={index} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <p className="font-medium text-slate-900 dark:text-white">{eventTitle(event, `Activity ${index + 1}`)}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant="muted">{kind}</Badge>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{formatDateTime(timestamp as string | number | Date | null | undefined)}</p>
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{display(event.detail ?? event.description ?? event.text ?? event.error ?? event.path ?? event.message, 'No detail')}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Live payload</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
              {typeof readPath(payload, ['jobs_html']) === 'string' || typeof readPath(payload, ['schedules_html']) === 'string' ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
                  Backend returned legacy HTML table rows. This frontend does not render backend HTML for safety; structured JSON is shown when available.
                </div>
              ) : null}
              <div className="rounded-xl bg-slate-950 p-4 text-xs text-slate-100">
                <pre className="mono-scroll max-h-[420px] overflow-auto whitespace-pre-wrap break-words">{JSON.stringify(data, null, 2)}</pre>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
