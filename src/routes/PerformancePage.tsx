import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Bot, Clock3, Database, Gauge, HardDrive, TimerReset, Workflow } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar } from 'recharts';
import { RefreshControl } from '../components/dashboard/RefreshControl';
import { MetricCard } from '../components/dashboard/MetricCard';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { CardSkeleton } from '../components/ui/Skeleton';
import { getPerformance } from '../lib/api';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { asRecord, boolLabel, chartSeries, display, normalizeList, readPath, toNumber, unwrapPayload } from './routeUtils';

function pickNumberKey(row: Record<string, unknown>, keys: string[], fallback = 0) {
  for (const key of keys) {
    const value = Number(row[key]);
    if (Number.isFinite(value)) return value;
  }
  return fallback;
}

function prepareSeries(series: Record<string, unknown>[], valueKeys: string[]) {
  return series.slice(-40).map((row, index) => ({
    name: String(row.time ?? row.timestamp ?? row.ts ?? row.path ?? row.label ?? index + 1),
    value: pickNumberKey(row, valueKeys),
  }));
}

function semaphoreText(value: unknown) {
  const row = asRecord(value);
  const inUse = readPath(row, ['in_use', 'used', 'active'], 0);
  const max = readPath(row, ['max', 'limit', 'capacity', 'total'], null);
  return max === null || max === undefined ? display(inUse, '0') : `${display(inUse, '0')} / ${display(max)}`;
}

export default function PerformancePage() {
  const auto = useAutoRefresh();
  const query = useQuery({ queryKey: ['admin', 'performance'], queryFn: getPerformance, refetchInterval: auto.refetchInterval });

  useEffect(() => {
    const refresh = () => query.refetch();
    window.addEventListener('manual-page-refresh', refresh);
    return () => window.removeEventListener('manual-page-refresh', refresh);
  }, [query]);

  if (query.isLoading) return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, index) => <CardSkeleton key={index} />)}</div>;
  if (query.isError) return <EmptyState title="Performance unavailable" description={query.error instanceof Error ? query.error.message : 'Could not load performance metrics.'} action={<Button onClick={() => query.refetch()}>Retry</Button>} />;

  const data = query.data;
  const payload = unwrapPayload(data, 'performance');
  const perf = payload;
  const web = asRecord(readPath(perf, ['web'], {}));
  const telegram = asRecord(readPath(perf, ['telegram'], {}));
  const semaphores = asRecord(readPath(perf, ['semaphores'], {}));
  const broadcast = asRecord(readPath(perf, ['broadcast'], {}));
  const stores = asRecord(readPath(perf, ['stores'], {}));
  const processInfo = asRecord(readPath(perf, ['process'], {}));

  const slowRows = normalizeList(web, ['recent_slow_requests', 'slow_requests']);
  const latency = prepareSeries(slowRows.length ? slowRows : chartSeries(data, ['latency_series', 'request_latency', 'latency.history', 'metrics.latency']), ['elapsed_ms', 'latency_ms', 'latency', 'p95', 'value']);
  const slow = prepareSeries(slowRows.length ? slowRows : chartSeries(data, ['slow_requests_series', 'slow_requests', 'slow.history', 'metrics.slow_requests']), ['count', 'elapsed_ms', 'slow_requests', 'value']);
  const recentJobs = normalizeList(broadcast, ['recent_jobs', 'jobs']);
  const jobSeries = prepareSeries(recentJobs, ['total', 'sent', 'success', 'success_count', 'failed', 'fail_count', 'value']);
  const active = prepareSeries(chartSeries(data, ['active_requests_series', 'active_requests_history', 'active.history', 'metrics.active_requests']), ['active', 'active_requests', 'value']);

  const activeRequests = readPath(web, ['active_requests'], readPath(data, ['active_requests', 'requests.active'], 0));

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Performance</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Runtime snapshot, slow requests, workers, and concurrency settings.</p>
        </div>
        <RefreshControl isFetching={query.isFetching} onRefresh={() => query.refetch()} paused={auto.paused} onTogglePause={() => auto.setPaused(!auto.paused)} showPause />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Active requests" value={display(activeRequests, '0')} subtitle={`Slow threshold: ${display(readPath(web, ['slow_request_threshold_ms'], '—'))} ms`} icon={<Activity className="h-5 w-5" />} />
        <MetricCard title="Recent slow requests" value={toNumber(slowRows.length, 0).toLocaleString()} icon={<TimerReset className="h-5 w-5" />} />
        <MetricCard title="Live poll" value={`${display(readPath(web, ['live_poll_s'], '—'))}s`} subtitle={`Counts TTL: ${display(readPath(web, ['counts_cache_ttl_s'], '—'))}s`} icon={<Clock3 className="h-5 w-5" />} />
        <MetricCard title="Telegram workers" value={display(readPath(telegram, ['concurrent_updates'], '—'))} subtitle={`Pool: ${display(readPath(telegram, ['connection_pool_size'], '—'))}`} icon={<Bot className="h-5 w-5" />} />
        <MetricCard title="TTS concurrency" value={semaphoreText(readPath(semaphores, ['tts'], {}))} icon={<Workflow className="h-5 w-5" />} />
        <MetricCard title="AI concurrency" value={semaphoreText(readPath(semaphores, ['ai'], {}))} icon={<Workflow className="h-5 w-5" />} />
        <MetricCard title="Broadcast workers" value={display(readPath(broadcast, ['workers'], '—'))} subtitle={`Active jobs: ${display(readPath(broadcast, ['active_jobs'], 0))}`} icon={<Gauge className="h-5 w-5" />} />
        <MetricCard title="Stores" value={boolLabel(readPath(stores, ['supabase'], null), 'Supabase OK', 'Supabase off')} subtitle={boolLabel(readPath(stores, ['redis'], null), 'Redis OK', 'Redis off')} icon={<Database className="h-5 w-5" />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Request latency / slow requests</CardTitle></CardHeader>
          <CardContent className="h-72">
            {latency.length === 0 ? <EmptyState title="No latency data" description="The backend has not captured slow request samples yet." /> : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={latency} margin={{ left: 0, right: 8, top: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} minTickGap={24} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="currentColor" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Slow request sample values</CardTitle></CardHeader>
          <CardContent className="h-72">
            {slow.length === 0 ? <EmptyState title="No slow request data" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={slow} margin={{ left: 0, right: 8, top: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} minTickGap={24} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="currentColor" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Broadcast recent jobs</CardTitle></CardHeader>
          <CardContent className="h-72">
            {jobSeries.length === 0 ? <EmptyState title="No broadcast job samples" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={jobSeries} margin={{ left: 0, right: 8, top: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} minTickGap={24} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="currentColor" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Active request history</CardTitle></CardHeader>
          <CardContent className="h-72">
            {active.length === 0 ? <EmptyState title="No active request history" description="Current active requests are still shown in the cards above." /> : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={active} margin={{ left: 0, right: 8, top: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} minTickGap={24} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="currentColor" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Runtime details</CardTitle></CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge variant="muted">Uptime: {display(readPath(perf, ['uptime'], '—'))}</Badge>
            <Badge variant="muted">RSS: {display(readPath(processInfo, ['max_rss_kb'], '—'))} KB</Badge>
            <Badge variant="muted">Scheduler active: {display(readPath(perf, ['scheduler.active_ids'], '—'))}</Badge>
          </div>
          <pre className="mono-scroll max-h-[520px] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-950 p-4 text-xs leading-6 text-slate-100">{JSON.stringify(data, null, 2)}</pre>
        </CardContent>
      </Card>
    </div>
  );
}
