import { useEffect, useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Clipboard, Clock3, Download, Play, ShieldCheck, TerminalSquare, XCircle } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { apiExplorerEndpoints, getEndpointDefinition, runApiExplorerEndpoint } from '../lib/api';
import { copyText, downloadTextFile } from '../lib/clipboard';
import { formatDateTime } from '../lib/dates';

function stringify(value: unknown) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value ?? '');
  }
}

export default function ApiExplorerPage() {
  const [selectedPath, setSelectedPath] = useState(apiExplorerEndpoints[0]?.path ?? '/readyz');
  const selectedEndpoint = useMemo(() => getEndpointDefinition(selectedPath), [selectedPath]);

  const mutation = useMutation({
    mutationFn: runApiExplorerEndpoint,
  });

  useEffect(() => {
    const refresh = () => mutation.mutate(selectedPath);
    window.addEventListener('manual-page-refresh', refresh);
    return () => window.removeEventListener('manual-page-refresh', refresh);
  }, [mutation, selectedPath]);

  const resultText = mutation.data ? stringify(mutation.data.data ?? mutation.data) : '';

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-950 dark:text-white">API Explorer</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Read-only endpoint tester for your separated API backend.</p>
        </div>
        <Button onClick={() => mutation.mutate(selectedPath)} isLoading={mutation.isPending}>
          <Play className="h-4 w-4" />
          Run request
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Endpoint</CardTitle>
              <CardDescription>Choose one backend API route. Arbitrary paths are disabled for safety.</CardDescription>
            </div>
            <TerminalSquare className="h-5 w-5 text-slate-400" />
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">API route</span>
              <select
                value={selectedPath}
                onChange={(event) => setSelectedPath(event.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-200/70 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-600 dark:focus:ring-slate-800/70"
              >
                {apiExplorerEndpoints.map((endpoint) => (
                  <option key={endpoint.path} value={endpoint.path}>
                    {endpoint.label} · {endpoint.path}
                  </option>
                ))}
              </select>
            </label>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/40">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="info">{selectedEndpoint.method}</Badge>
                <Badge variant={selectedEndpoint.authRequired ? 'warning' : 'success'}>
                  {selectedEndpoint.authRequired ? 'Session required' : 'Public health check'}
                </Badge>
                <Badge variant="muted">{selectedEndpoint.responseType.toUpperCase()}</Badge>
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{selectedEndpoint.description}</p>
              <code className="mt-3 block rounded-xl bg-white px-3 py-2 text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">{selectedEndpoint.path}</code>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <Button variant="outline" onClick={() => copyText(selectedEndpoint.path, 'Endpoint path copied')}>
                <Clipboard className="h-4 w-4" />
                Copy path
              </Button>
              <Button variant="secondary" onClick={() => mutation.mutate(selectedPath)} isLoading={mutation.isPending}>
                <Play className="h-4 w-4" />
                Test endpoint
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Response</CardTitle>
              <CardDescription>Shows parsed JSON or safe metadata for PDF/blob responses.</CardDescription>
            </div>
            {mutation.data ? (
              <Badge variant={mutation.data.ok ? 'success' : 'danger'}>
                {mutation.data.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                {mutation.data.ok ? 'OK' : 'Failed'}
              </Badge>
            ) : null}
          </CardHeader>
          <CardContent>
            {!mutation.data && !mutation.isPending ? (
              <EmptyState
                title="No request yet"
                description="Select an endpoint and click Run request to inspect the backend response."
                action={<Button onClick={() => mutation.mutate(selectedPath)}>Run request</Button>}
              />
            ) : null}

            {mutation.isPending ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
                Running request...
              </div>
            ) : null}

            {mutation.data ? (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Latency</p>
                    <p className="mt-1 flex items-center gap-2 text-lg font-semibold text-slate-950 dark:text-white">
                      <Clock3 className="h-4 w-4" /> {mutation.data.latencyMs}ms
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Active server</p>
                    <p className="mt-1 truncate text-sm font-semibold text-slate-950 dark:text-white">{mutation.data.activeBaseUrl}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Fetched</p>
                    <p className="mt-1 text-sm font-semibold text-slate-950 dark:text-white">{formatDateTime(mutation.data.fetchedAt)}</p>
                  </div>
                </div>

                {mutation.data.error ? (
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                    {mutation.data.error}
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => copyText(resultText, 'Response copied')}>
                    <Clipboard className="h-4 w-4" /> Copy response
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadTextFile(`api-response-${selectedEndpoint.path.replace(/[^a-z0-9]+/gi, '-')}.json`, resultText)}
                  >
                    <Download className="h-4 w-4" /> Export JSON
                  </Button>
                </div>

                <pre className="mono-scroll max-h-[560px] overflow-auto whitespace-pre-wrap break-words rounded-2xl bg-slate-950 p-4 text-xs leading-6 text-slate-100">{resultText}</pre>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Security note</CardTitle>
            <CardDescription>This page only calls known admin endpoints and never stores admin secrets in localStorage.</CardDescription>
          </div>
          <ShieldCheck className="h-5 w-5 text-slate-400" />
        </CardHeader>
      </Card>
    </div>
  );
}
