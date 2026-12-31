import { useQuery } from '@tanstack/react-query';
import { fetchModelUsage, fetchSystemHealth } from '../api/models';
import { AUTO_REFRESH_MS } from './useSummary';

export function useModels() {
  return useQuery({
    queryKey: ['models'],
    queryFn: fetchModelUsage,
    refetchInterval: AUTO_REFRESH_MS,
  });
}

export function useSystemHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: fetchSystemHealth,
    refetchInterval: AUTO_REFRESH_MS,
  });
}
