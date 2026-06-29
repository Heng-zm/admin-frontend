import { Link } from 'react-router-dom';
import { Home, SearchX } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export default function NotFoundPage() {
  return (
    <div className="safe-px flex min-h-screen items-center justify-center p-4">
      <Card className="max-w-lg p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
          <SearchX className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white">Page not found</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">The dashboard route you opened does not exist.</p>
        <Link to="/" className="mt-6 inline-block">
          <Button>
            <Home className="h-4 w-4" />
            Back to dashboard
          </Button>
        </Link>
      </Card>
    </div>
  );
}
