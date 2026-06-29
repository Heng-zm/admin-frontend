import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Clock3, Gauge, TimerReset, Workflow } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar } from 'recharts';
import { RefreshControl } from '../components/dashboard/RefreshControl';
import { MetricCard } from '../components/dashboard/MetricCard';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { CardSkeleton } from '../components/ui/Skeleton';
import { getPerformance } from '../lib/api';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { chartSeries, display, readPath } from './routeUtils';

function pickNumberKey(row: Record<string, unknown>, keys: string[], fallback = 0) {
  for (const key of keys) {
    const value = Number(row[key]);
    if (Number.isFinite(value)) return value;
  }
  return fallback;
}

function prepareSeries(series: Record<string, unknown>[], valueKeys: string[]) {
  return series.slice(-40).map((row, index) => ({
    name: String(row.time ?? row.timestamp ?? row.label ?? index + 1),
    value: pickNumberKey(row, valueKeys),
  }));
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
  const latency = prepareSeries(chartSeries(data, ['latency_series', 'request_latency', 'latency.history', 'metrics.latency']), ['latency_ms', 'latency', 'p95', 'value']);
  const slow = prepareSeries(chartSeries(data, ['slow_requests_series', 'slow_requests', 'slow.history', 'metrics.slow_requests']), ['count', 'slow_requests', 'value']);
  const active = prepareSeries(chartSeries(data, ['active_requests_series', 'active_requests_history', 'active.history', 'metrics.active_requests']), ['active', 'active_requests', 'value']);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Performance</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Charts use flexible response keys and stay empty-safe.</p>
        </div>
        <RefreshControl isFetching={query.isFetching} onRefresh={() => query.refetch()} paused={auto.paused} onTogglePause={() => auto.setPaused(!auto.paused)} showPause />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Request latency" value={display(readPath(data, ['latency_ms', 'latency.p95_ms', 'request_latency_ms']))} icon={<Clock3 className="h-5 w-5" />} />
        <MetricCard title="Slow requests" value={display(readPath(data, ['slow_requests', 'slow.count'], 0))} icon={<TimerReset className="h-5 w-5" />} />
        <MetricCard title="Active requests" value={display(readPath(data, ['active_requests', 'requests.active'], 0))} icon={<Activity className="h-5 w-5" />} />
        <MetricCard title="Workers" value={display(readPath(data, ['workers', 'worker_count', 'concurrency.workers'], '—'))} icon={<Workflow className="h-5 w-5" />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Request latency</CardTitle></CardHeader>
          <CardContent className="h-72">
            {latency.length === 0 ? <EmptyState title="No latency data" /> : (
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
          <CardHeader><CardTitle>Slow requests</CardTitle></CardHeader>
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

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Active requests</CardTitle></CardHeader>
          <CardContent className="h-72">
            {active.length === 0 ? <EmptyState title="No active request history" /> : (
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

        <MetricCard title="Worker/concurrency settings" value={display(readPath(data, ['concurrency', 'settings', 'worker_settings'], 'No settings returned'))} icon={<Gauge className="h-5 w-5" />} className="lg:col-span-2" />
      </div>
    </div>
  );
}
