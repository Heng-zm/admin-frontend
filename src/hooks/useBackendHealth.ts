import { useQuery } from '@tanstack/react-query';
import { checkBackendHealth } from '../lib/api';

export function useBackendHealth(refetchInterval = 60_000) {
  return useQuery({
    queryKey: ['backend-health'],
    queryFn: checkBackendHealth,
    refetchInterval,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}
