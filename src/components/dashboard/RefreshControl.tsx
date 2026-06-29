import { Pause, Play, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';

interface RefreshControlProps {
  isFetching?: boolean;
  paused?: boolean;
  onRefresh?: () => void;
  onTogglePause?: () => void;
  showPause?: boolean;
}

export function RefreshControl({ isFetching, paused, onRefresh, onTogglePause, showPause = false }: RefreshControlProps) {
  return (
    <div className="flex items-center gap-2">
      {showPause ? (
        <Button variant="outline" size="sm" onClick={onTogglePause}>
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          {paused ? 'Resume' : 'Pause'}
        </Button>
      ) : null}
      <Button variant="outline" size="sm" onClick={onRefresh} isLoading={isFetching}>
        <RefreshCw className="h-4 w-4" />
        Refresh
      </Button>
    </div>
  );
}
