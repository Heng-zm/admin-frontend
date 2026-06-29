import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Bot, CalendarClock, Database, Film, GitBranch, HardDrive, KeyRound, RadioTower, Server, ShieldCheck, Users, Zap } from 'lucide-react';
import { BackendStatus } from '../components/dashboard/BackendStatus';
import { HealthCard } from '../components/dashboard/HealthCard';
import { MetricCard } from '../components/dashboard/MetricCard';
import { RefreshControl } from '../components/dashboard/RefreshControl';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { CardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { getActiveBaseUrl, getStatus } from '../lib/api';
import { formatDuration } from '../lib/dates';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { boolLabel, boolTone, display, formatCount, healthTone, readPath, unwrapPayload } from './routeUtils';

function uptimeText(value: unknown) {
  if (typeof value === 'number') return formatDuration(value);
  if (typeof value === 'string' && value.trim()) return value;
  return '—';
}

function metric(data: unknown, paths: string[], fallback: unknown = 0) {
  return display(readPath(data, paths, fallback));
}

export default function DashboardPage() {
  const { refetchInterval } = useAutoRefresh();
  const query = useQuery({ queryKey: ['admin', 'status'], queryFn: getStatus, refetchInterval });

  useEffect(() => {
    const refresh = () => query.refetch();
    window.addEventListener('manual-page-refresh', refresh);
    return () => window.removeEventListener('manual-page-refresh', refresh);
  }, [query]);

  const status = query.data;
  const payload = unwrapPayload(status, 'status');
  const counts = unwrapPayload(readPath(payload, ['counts'], {}), 'counts');
  const performance = unwrapPayload(readPath(payload, ['performance'], {}), 'performance');

  const botMode = readPath(payload, ['bot_mode', 'bot.mode', 'mode'], '—');
  const webhookReady = readPath(payload, ['webhook_ready', 'telegram.webhook_ready', 'webhook.ready', 'webhook.status', 'webhook_status'], null);
  const supabaseOn = readPath(payload, ['supabase_on', 'stores.supabase', 'performance.stores.supabase', 'supabase.status', 'supabase'], null);
  const redisOn = readPath(payload, ['redis_on', 'stores.redis', 'performance.stores.redis', 'redis.status', 'redis'], null);
  const ffmpegOk = readPath(payload, ['ffmpeg_ok', 'ffmpeg.ok', 'ffmpeg.status', 'services.ffmpeg'], null);
  const botStatus = readPath(payload, ['bot.status', 'bot_status', 'status.bot'], payload?.ok === true ? 'online' : 'unknown');

  if (query.isLoading) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Overview</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading backend health and bot metrics...</p>
          </div>
          <RefreshControl isFetching />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 10 }).map((_, index) => <CardSkeleton key={index} />)}
        </div>
      </div>
    );
  }

  if (query.isError) {
    return (
      <EmptyState
        title="Backend unavailable"
        description={query.error instanceof Error ? query.error.message : 'The dashboard could not reach any configured backend server.'}
        action={<Button onClick={() => query.refetch()}>Retry</Button>}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Overview</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Auto-refreshes every 30 seconds by default.</p>
        </div>
        <RefreshControl isFetching={query.isFetching} onRefresh={() => query.refetch()} />
      </div>

      <BackendStatus />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <HealthCard title="Bot status" value={display(botStatus)} detail={`Mode: ${display(botMode)}`} tone={healthTone(botStatus)} icon={<Bot className="h-5 w-5" />} />
        <HealthCard title="Webhook status" value={boolLabel(webhookReady, 'Ready', 'Not ready')} tone={boolTone(webhookReady)} icon={<GitBranch className="h-5 w-5" />} />
        <HealthCard title="Supabase" value={boolLabel(supabaseOn)} tone={boolTone(supabaseOn)} icon={<Database className="h-5 w-5" />} />
        <HealthCard title="Redis" value={boolLabel(redisOn)} tone={boolTone(redisOn)} icon={<HardDrive className="h-5 w-5" />} />
        <HealthCard title="FFmpeg" value={boolLabel(ffmpegOk, 'OK', 'Error')} tone={boolTone(ffmpegOk)} icon={<Film className="h-5 w-5" />} />
        <MetricCard title="Uptime" value={uptimeText(readPath(payload, ['uptime_seconds', 'uptime', 'performance.uptime', 'server.uptime_seconds']))} icon={<Activity className="h-5 w-5" />} />
        <MetricCard title="Active requests" value={metric(payload, ['performance.web.active_requests', 'web.active_requests', 'active_requests', 'requests.active', 'server.active_requests'], readPath(performance, ['web.active_requests'], 0))} icon={<Zap className="h-5 w-5" />} />
        <MetricCard title="Bot mode" value={display(botMode)} icon={<RadioTower className="h-5 w-5" />} />
        <MetricCard title="Users" value={formatCount(readPath(counts, ['users', 'total_users'], 0))} subtitle={`Blocked: ${formatCount(readPath(counts, ['blocked', 'blocked_users'], 0))}`} icon={<Users className="h-5 w-5" />} />
        <MetricCard title="Schedules" value={formatCount(readPath(counts, ['schedules'], 0))} subtitle={`Pending ${formatCount(readPath(counts, ['pending'], 0))} · Failed ${formatCount(readPath(counts, ['failed'], 0))}`} icon={<CalendarClock className="h-5 w-5" />} />
        <MetricCard title="API keys" value={formatCount(readPath(counts, ['api_keys', 'active_api_keys'], 0))} icon={<KeyRound className="h-5 w-5" />} />
        <MetricCard title="Temp files" value={formatCount(readPath(payload, ['temp_count'], 0))} subtitle={boolLabel(readPath(payload, ['temp_ok'], null), 'Temp directory OK', 'Temp issue', 'Temp status unknown')} icon={<HardDrive className="h-5 w-5" />} />
        <MetricCard title="Active backend" value={<span className="block max-w-full truncate text-base">{getActiveBaseUrl()}</span>} icon={<Server className="h-5 w-5" />} className="sm:col-span-2 xl:col-span-2" />
        <MetricCard title="Security mode" value={boolLabel(readPath(payload, ['backend_only', 'BACKEND_ONLY'], true), 'API only', 'Frontend enabled', 'API only')} subtitle="Separated frontend · cookie/session auth" icon={<ShieldCheck className="h-5 w-5" />} className="sm:col-span-2 xl:col-span-2" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>API response check</CardTitle>
        </CardHeader>
        <CardContent>
          <details className="group">
            <summary className="cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-200">Open raw status payload for debugging</summary>
            <pre className="mono-scroll mt-4 max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-950 p-4 text-xs leading-6 text-slate-100">{JSON.stringify(status, null, 2)}</pre>
          </details>
        </CardContent>
      </Card>
    </div>
  );
}
