import React from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface State {
  hasError: boolean;
  message?: string;
}

export class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center p-6">
          <Card className="max-w-lg p-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300">
              <TriangleAlert className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-semibold text-slate-950 dark:text-white">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{this.state.message ?? 'The dashboard crashed safely. Please reload the page.'}</p>
            <Button className="mt-5" onClick={() => window.location.reload()}>Reload dashboard</Button>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}
