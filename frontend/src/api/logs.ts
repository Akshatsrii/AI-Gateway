import { apiRequest, simulateLatency, USE_MOCK } from './client';
import { mockRequestLogs } from './mockData';
import type { PaginatedResponse, RequestLog, RequestLogFilters } from '../types';

export async function fetchRequestLogs(
  filters: RequestLogFilters = {}
): Promise<PaginatedResponse<RequestLog>> {
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 10;

  if (USE_MOCK) {
    let items = [...mockRequestLogs];

    if (filters.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter(
        (r) =>
          r.id.toLowerCase().includes(q) ||
          r.model.toLowerCase().includes(q) ||
          r.apiKeyName.toLowerCase().includes(q) ||
          r.routeReason.toLowerCase().includes(q)
      );
    }

    if (filters.cacheStatus && filters.cacheStatus !== 'all') {
      items = items.filter((r) => r.cacheStatus === filters.cacheStatus);
    }

    if (filters.tier && filters.tier !== 'all') {
      items = items.filter((r) => r.tier === filters.tier);
    }

    if (filters.provider && filters.provider !== 'all') {
      items = items.filter((r) => r.provider === filters.provider);
    }

    if (filters.status === 'ok') {
      items = items.filter((r) => r.errorCode === null);
    } else if (filters.status === 'error') {
      items = items.filter((r) => r.errorCode !== null);
    }

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;

    return simulateLatency(
      {
        data: items.slice(start, start + pageSize),
        total,
        page: safePage,
        pageSize,
        totalPages,
      },
      260
    );
  }

  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  if (filters.search) params.set('search', filters.search);
  if (filters.cacheStatus && filters.cacheStatus !== 'all') params.set('cacheStatus', filters.cacheStatus);
  if (filters.tier && filters.tier !== 'all') params.set('tier', filters.tier);
  if (filters.provider && filters.provider !== 'all') params.set('provider', filters.provider);
  if (filters.status && filters.status !== 'all') params.set('status', filters.status);

  return apiRequest<PaginatedResponse<RequestLog>>(`/admin/requests?${params.toString()}`);
}
