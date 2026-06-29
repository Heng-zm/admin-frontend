import { useEffect, useState } from 'react';
import { readSettings, subscribeSettings } from '../lib/storage';

export function useAutoRefresh(defaultPaused = false) {
  const [paused, setPaused] = useState(defaultPaused);
  const [intervalMs, setIntervalMs] = useState(() => readSettings().refreshIntervalMs);

  useEffect(() => subscribeSettings((settings) => setIntervalMs(settings.refreshIntervalMs)), []);

  const refetchInterval: number | false = paused ? false : intervalMs;

  return {
    paused,
    setPaused,
    intervalMs,
    refetchInterval,
  };
}
