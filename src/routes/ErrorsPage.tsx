import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clipboard, Search, TriangleAlert } from 'lucide-react';
import { RefreshControl } from '../components/dashboard/RefreshControl';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { CardSkeleton } from '../components/ui/Skeleton';
import { toast } from '../components/ui/Toast';
import { getErrors } from '../lib/api';
import { formatDateTime } from '../lib/dates';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { display, normalizeList } from './routeUtils';

function severityVariant(severity: unknown) {
  const text = String(severity ?? '').toLowerCase();
  if (['critical', 'fatal', 'error', 'high'].some((item) => text.includes(item))) return 'danger' as const;
  if (['warn', 'medium'].some((item) => text.includes(item))) return 'warning' as const;
  if (['info', 'low'].some((item) => text.includes(item))) return 'info' as const;
  return 'muted' as const;
}

function errorText(error: Record<string, unknown>) {
  return [error.message, error.error, error.detail, error.traceback, error.exception, error.path, error.location, error.source, error.fingerprint, error.context]
    .filter(Boolean)
    .map(String)
    .join('\n');
}

export default function ErrorsPage() {
  const auto = useAutoRefresh(true);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);
  const query = useQuery({ queryKey: ['admin', 'errors'], queryFn: getErrors, refetchInterval: auto.refetchInterval });

  useEffect(() => {
    const refresh = () => query.refetch();
    window.addEventListener('manual-page-refresh', refresh);
    return () => window.removeEventListener('manual-page-refresh', refresh);
  }, [query]);

  const errors = useMemo(() => {
    const list = normalizeList(query.data, ['errors', 'logs', 'items', 'data', 'groups', 'recent_errors']);
    const needle = search.trim().toLowerCase();
    if (!needle) return list;
    return list.filter((item) => errorText(item).toLowerCase().includes(needle));
  }, [query.data, search]);

  const copyError = async (error: Record<string, unknown>) => {
    await navigator.clipboard.writeText(errorText(error));
    toast.success('Copied error detail');
  };

  if (query.isLoading) return <div className="space-y-4">{Array.from({ length: 4 }).map((_, index) => <CardSkeleton key={index} />)}</div>;
  if (query.isError) return <EmptyState title="Error logs unavailable" description={query.error instanceof Error ? query.error.message : 'Could not load error logs.'} action={<Button onClick={() => query.refetch()}>Retry</Button>} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Error Logs</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Search, expand, and copy clean traceback details.</p>
        </div>
        <RefreshControl isFetching={query.isFetching} onRefresh={() => query.refetch()} paused={auto.paused} onTogglePause={() => auto.setPaused(!auto.paused)} showPause />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            label="Search errors"
            placeholder="message, path, traceback, severity..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </CardContent>
      </Card>

      {errors.length === 0 ? (
        <EmptyState title="No errors found" description="No error logs matched the current filter." icon={<Search className="h-6 w-6" />} />
      ) : (
        <div className="space-y-3">
          {errors.map((error, index) => {
            const severity = error.severity ?? error.level ?? error.type ?? error.status ?? 'error';
            const title = display(error.message ?? error.error ?? error.exception ?? error.source ?? 'Unhandled error');
            const detail = errorText(error);
            const timestamp = error.timestamp ?? error.created_at ?? error.time ?? error.date ?? error.ts ?? error.last_seen_at;
            return (
              <Card key={index} className="overflow-hidden">
                <button type="button" className="flex w-full items-start gap-4 p-5 text-left" onClick={() => setExpanded(expanded === index ? null : index)}>
                  <div className="mt-1 rounded-xl bg-red-50 p-2 text-red-600 dark:bg-red-950 dark:text-red-300">
                    <TriangleAlert className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={severityVariant(severity)}>{display(severity)}</Badge>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{formatDateTime(timestamp as string | number | Date | null | undefined)}</span>
                    </div>
                    <p className="mt-2 line-clamp-2 font-medium text-slate-950 dark:text-white">{title}</p>
                    <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">{display(error.path ?? error.location ?? error.module ?? error.source, 'No source path')}</p>
                  </div>
                </button>
                {expanded === index ? (
                  <div className="border-t border-slate-200 p-5 dark:border-slate-800">
                    <div className="mb-3 flex justify-end">
                      <Button variant="outline" size="sm" onClick={() => copyError(error)}>
                        <Clipboard className="h-4 w-4" />
                        Copy error
                      </Button>
                    </div>
                    <pre className="mono-scroll max-h-[520px] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-950 p-4 text-xs leading-6 text-slate-100">{detail || JSON.stringify(error, null, 2)}</pre>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
