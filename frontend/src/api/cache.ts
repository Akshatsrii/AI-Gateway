import { apiRequest, simulateLatency, USE_MOCK } from './client';
import { mockSemanticCache } from './mockData';
import type { SemanticCacheEntry } from '../types';

let inMemoryCache: SemanticCacheEntry[] = mockSemanticCache.map((c) => ({ ...c }));

export async function fetchSemanticCache(search?: string, mode?: 'all' | 'active' | 'shadow'): Promise<SemanticCacheEntry[]> {
  if (USE_MOCK) {
    let items = inMemoryCache.map((c) => ({ ...c }));
    if (mode && mode !== 'all') {
      items = items.filter((c) => c.mode === mode);
    }
    if (search?.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(
        (c) =>
          c.question.toLowerCase().includes(q) ||
          c.answer.toLowerCase().includes(q) ||
          c.scopeHash.toLowerCase().includes(q)
      );
    }
    return simulateLatency(items, 240);
  }

  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (mode && mode !== 'all') params.set('mode', mode);
  return apiRequest<SemanticCacheEntry[]>(`/admin/cache?${params.toString()}`);
}

export async function deleteSemanticCacheEntry(id: string): Promise<void> {
  if (USE_MOCK) {
    inMemoryCache = inMemoryCache.filter((c) => c.id !== id);
    return simulateLatency(undefined, 260);
  }
  await apiRequest<void>(`/admin/cache/${id}`, {
    method: 'DELETE',
  });
}
