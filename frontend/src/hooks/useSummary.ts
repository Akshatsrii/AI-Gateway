import { useQuery } from '@tanstack/react-query';
import { fetchStatsSummary, fetchStatsTimeseries } from '../api/stats';

export const AUTO_REFRESH_MS = 30_000;

export function useSummary(days = 7) {
  return useQuery({
    queryKey: ['stats', 'summary', days],
    queryFn: () => fetchStatsSummary(days),
    refetchInterval: AUTO_REFRESH_MS,
  });
}

export function useTimeseries(days = 7) {
  return useQuery({
    queryKey: ['stats', 'timeseries', days],
    queryFn: () => fetchStatsTimeseries(days),
    refetchInterval: AUTO_REFRESH_MS,
  });
}
