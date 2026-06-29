import { useState } from 'react';
import { ServerOff } from 'lucide-react';
import { checkBackendHealth } from '../../lib/api';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export function BackendUnavailableScreen({ onRecovered }: { onRecovered: () => void }) {
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState('Both configured backend servers are unavailable right now.');

  const retry = async () => {
    setChecking(true);
    try {
      const health = await checkBackendHealth();
      if (!health.allOffline) {
        onRecovered();
        window.location.reload();
        return;
      }
      setMessage('Still unavailable. Check Render service status, backend CORS, and /readyz or /ping.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Health check failed.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="safe-px flex min-h-screen items-center justify-center p-4">
      <Card className="max-w-lg p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300">
          <ServerOff className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white">Backend unavailable</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">{message}</p>
        <Button className="mt-6" onClick={retry} isLoading={checking}>Retry connection</Button>
      </Card>
    </div>
  );
}
