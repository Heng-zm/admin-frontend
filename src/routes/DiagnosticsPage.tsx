import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Clipboard, Download, Globe2, RefreshCw, Server, ShieldAlert, Wifi, WifiOff } from 'lucide-react';
import { BackendStatus } from '../components/dashboard/BackendStatus';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusDot } from '../components/ui/StatusDot';
import { runDiagnostics } from '../lib/api';
import { copyText, downloadTextFile } from '../lib/clipboard';
import { formatDateTime } from '../lib/dates';

function stringify(value: unknown) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value ?? '');
  }
}

export default function DiagnosticsPage() {
  const query = useQuery({
    queryKey: ['admin', 'diagnostics'],
    queryFn: runDiagnostics,
    refetchOnWindowFocus: false,
    retry: false,
  });

  useEffect(() => {
    const refresh = () => query.refetch();
    window.addEventListener('manual-page-refresh', refresh);
    return () => window.removeEventListener('manual-page-refresh', refresh);
  }, [query]);

  const data = query.data;
  const raw = data ? stringify(data) : '';
  const okCount = data?.endpoints.filter((item) => item.ok).length ?? 0;
  const failCount = data ? data.endpoints.length - okCount : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Diagnostics</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">One-click frontend, session, backend, and endpoint health report.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {data ? (
            <>
              <Button variant="outline" onClick={() => copyText(raw, 'Diagnostics copied')}>
                <Clipboard className="h-4 w-4" /> Copy
              </Button>
              <Button variant="outline" onClick={() => downloadTextFile('bot-admin-diagnostics.json', raw)}>
                <Download className="h-4 w-4" /> Export
              </Button>
            </>
          ) : null}
          <Button onClick={() => query.refetch()} isLoading={query.isFetching}>
            <RefreshCw className="h-4 w-4" /> Run checks
          </Button>
        </div>
      </div>

      <BackendStatus />

      {query.isError ? (
        <EmptyState
          title="Diagnostics failed"
          description={query.error instanceof Error ? query.error.message : 'The diagnostics check could not complete.'}
          action={<Button onClick={() => query.refetch()}>Retry</Button>}
        />
      ) : null}

      {query.isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white/85 p-6 text-sm text-slate-500 shadow-soft dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-400">
          Running diagnostics...
        </div>
      ) : null}

      {data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardContent className="pt-5">
                <p className="text-sm text-slate-500 dark:text-slate-400">Overall</p>
                <p className="mt-2 flex items-center gap-2 text-2xl font-semibold text-slate-950 dark:text-white">
                  <StatusDot tone={failCount === 0 && !data.health.allOffline ? 'success' : 'warning'} pulse />
                  {failCount === 0 && !data.health.allOffline ? 'Healthy' : 'Needs review'}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-sm text-slate-500 dark:text-slate-400">Endpoints</p>
                <p className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">{okCount}/{data.endpoints.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-sm text-slate-500 dark:text-slate-400">Browser network</p>
                <p className="mt-2 flex items-center gap-2 text-2xl font-semibold text-slate-950 dark:text-white">
                  {data.browser.online ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}
                  {data.browser.online ? 'Online' : 'Offline'}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-sm text-slate-500 dark:text-slate-400">Generated</p>
                <p className="mt-2 text-sm font-semibold text-slate-950 dark:text-white">{formatDateTime(data.generatedAt)}</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Backend servers</CardTitle>
                  <CardDescription>Configured primary, secondary, and fallback URLs.</CardDescription>
                </div>
                <Server className="h-5 w-5 text-slate-400" />
              </CardHeader>
              <CardContent className="space-y-3">
                {data.health.servers.map((server) => (
                  <div key={server.url} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <StatusDot tone={server.online ? 'success' : 'danger'} pulse={server.online} />
                        <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">{server.url}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="muted">{server.role}</Badge>
                        <Badge variant={server.online ? 'success' : 'danger'}>{server.online ? 'Online' : 'Offline'}</Badge>
                        {server.latencyMs ? <Badge variant="info">{server.latencyMs}ms</Badge> : null}
                      </div>
                    </div>
                    {server.error ? <p className="mt-2 text-xs text-red-500 dark:text-red-400">{server.error}</p> : null}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Browser and session</CardTitle>
                  <CardDescription>Useful info when debugging CORS, cookies, and deployment.</CardDescription>
                </div>
                <Globe2 className="h-5 w-5 text-slate-400" />
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Active backend</p>
                  <p className="mt-1 break-all font-semibold text-slate-950 dark:text-white">{data.activeBaseUrl}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Timezone</p>
                    <p className="mt-1 font-semibold text-slate-950 dark:text-white">{data.browser.timezone}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Language</p>
                    <p className="mt-1 font-semibold text-slate-950 dark:text-white">{data.browser.language}</p>
                  </div>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  <div className="flex gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 flex-none" />
                    <p className="text-sm">If auth endpoints fail but health checks pass, check backend CORS allowed origins, cookie SameSite=None, Secure=true, and admin session domain settings.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Endpoint checks</CardTitle>
                <CardDescription>Each check uses credentials include and active failover behavior.</CardDescription>
              </div>
              <Activity className="h-5 w-5 text-slate-400" />
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="hidden grid-cols-[1.2fr_1.4fr_0.7fr_0.7fr_1fr] gap-3 bg-slate-50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900/50 dark:text-slate-400 md:grid">
                  <span>Name</span><span>Path</span><span>Status</span><span>Latency</span><span>Checked</span>
                </div>
                {data.endpoints.map((endpoint) => (
                  <div key={endpoint.path} className="grid gap-2 border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800 md:grid-cols-[1.2fr_1.4fr_0.7fr_0.7fr_1fr] md:items-center">
                    <div className="font-semibold text-slate-950 dark:text-white">{endpoint.name}</div>
                    <code className="break-all rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-700 dark:bg-slate-900 dark:text-slate-300">{endpoint.path}</code>
                    <Badge variant={endpoint.ok ? 'success' : 'danger'}>{endpoint.ok ? 'OK' : `Failed${endpoint.status ? ` ${endpoint.status}` : ''}`}</Badge>
                    <span className="text-slate-600 dark:text-slate-300">{endpoint.latencyMs ?? '—'}ms</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{formatDateTime(endpoint.checkedAt)}</span>
                    {endpoint.error ? <p className="md:col-span-5 text-xs text-red-500 dark:text-red-400">{endpoint.error}</p> : null}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Raw diagnostics JSON</CardTitle>
                <CardDescription>Send this when asking for debugging help.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <pre className="mono-scroll max-h-[520px] overflow-auto whitespace-pre-wrap break-words rounded-2xl bg-slate-950 p-4 text-xs leading-6 text-slate-100">{raw}</pre>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
