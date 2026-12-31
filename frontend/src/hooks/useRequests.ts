import { useQuery } from '@tanstack/react-query';
import { fetchRequestLogs } from '../api/logs';
import type { RequestLogFilters } from '../types';
import { AUTO_REFRESH_MS } from './useSummary';

export function useRequests(filters: RequestLogFilters) {
  return useQuery({
    queryKey: ['requests', filters],
    queryFn: () => fetchRequestLogs(filters),
    refetchInterval: AUTO_REFRESH_MS,
    placeholderData: (prev) => prev,
  });
}
