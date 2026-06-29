import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Bot, Database, Film, GitBranch, HardDrive, RadioTower, Server, ShieldCheck, Zap } from 'lucide-react';
import { BackendStatus } from '../components/dashboard/BackendStatus';
import { HealthCard } from '../components/dashboard/HealthCard';
import { MetricCard } from '../components/dashboard/MetricCard';
import { RefreshControl } from '../components/dashboard/RefreshControl';
import { CardSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { getActiveBaseUrl, getStatus } from '../lib/api';
import { formatDuration } from '../lib/dates';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { display, healthTone, readPath } from './routeUtils';

export default function DashboardPage() {
  const { refetchInterval } = useAutoRefresh();
  const query = useQuery({ queryKey: ['admin', 'status'], queryFn: getStatus, refetchInterval });

  useEffect(() => {
    const refresh = () => query.refetch();
    window.addEventListener('manual-page-refresh', refresh);
    return () => window.removeEventListener('manual-page-refresh', refresh);
  }, [query]);

  const status = query.data;
  const botStatus = readPath(status, ['bot.status', 'bot_status', 'status', 'bot'], 'unknown');
  const webhookStatus = readPath(status, ['webhook.status', 'webhook_status', 'webhook'], 'unknown');
  const supabaseStatus = readPath(status, ['supabase.status', 'supabase_status', 'supabase'], 'unknown');
  const redisStatus = readPath(status, ['redis.status', 'redis_status', 'redis'], 'unknown');
  const ffmpegStatus = readPath(status, ['ffmpeg.status', 'ffmpeg_status', 'ffmpeg'], 'unknown');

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
          {Array.from({ length: 8 }).map((_, index) => <CardSkeleton key={index} />)}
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
        <HealthCard title="Bot status" value={display(botStatus)} tone={healthTone(botStatus)} icon={<Bot className="h-5 w-5" />} />
        <HealthCard title="Webhook status" value={display(webhookStatus)} tone={healthTone(webhookStatus)} icon={<GitBranch className="h-5 w-5" />} />
        <HealthCard title="Supabase" value={display(supabaseStatus)} tone={healthTone(supabaseStatus)} icon={<Database className="h-5 w-5" />} />
        <HealthCard title="Redis" value={display(redisStatus)} tone={healthTone(redisStatus)} icon={<HardDrive className="h-5 w-5" />} />
        <HealthCard title="FFmpeg" value={display(ffmpegStatus)} tone={healthTone(ffmpegStatus)} icon={<Film className="h-5 w-5" />} />
        <MetricCard title="Uptime" value={formatDuration(readPath(status, ['uptime_seconds', 'uptime', 'server.uptime_seconds']))} icon={<Activity className="h-5 w-5" />} />
        <MetricCard title="Active requests" value={display(readPath(status, ['active_requests', 'requests.active', 'server.active_requests'], 0))} icon={<Zap className="h-5 w-5" />} />
        <MetricCard title="Bot mode" value={display(readPath(status, ['bot_mode', 'mode', 'bot.mode'], '—'))} icon={<RadioTower className="h-5 w-5" />} />
        <MetricCard title="Active backend" value={<span className="block max-w-full truncate text-base">{getActiveBaseUrl()}</span>} icon={<Server className="h-5 w-5" />} className="sm:col-span-2 xl:col-span-2" />
        <MetricCard title="Security mode" value={display(readPath(status, ['backend_only', 'BACKEND_ONLY'], 'API only'))} subtitle="WEB_ADMIN_FRONTEND_ENABLED=false on backend" icon={<ShieldCheck className="h-5 w-5" />} className="sm:col-span-2 xl:col-span-2" />
      </div>
    </div>
  );
}
