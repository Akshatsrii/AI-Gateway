import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteSemanticCacheEntry, fetchSemanticCache } from '../api/cache';
import { AUTO_REFRESH_MS } from './useSummary';

export function useSemanticCache(search?: string, mode: 'all' | 'active' | 'shadow' = 'all') {
  return useQuery({
    queryKey: ['cache', search, mode],
    queryFn: () => fetchSemanticCache(search, mode),
    refetchInterval: AUTO_REFRESH_MS,
  });
}

export function useDeleteCacheEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteSemanticCacheEntry(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cache'] });
      void queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });
}
