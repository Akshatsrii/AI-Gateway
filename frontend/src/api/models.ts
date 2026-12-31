import { apiRequest, simulateLatency, USE_MOCK } from './client';
import { mockModelUsage, mockSystemHealth } from './mockData';
import type { ModelUsage, SystemHealth } from '../types';

export async function fetchModelUsage(): Promise<ModelUsage[]> {
  if (USE_MOCK) {
    return simulateLatency(
      mockModelUsage.map((m) => ({ ...m })),
      260
    );
  }
  return apiRequest<ModelUsage[]>('/admin/models');
}

export async function fetchSystemHealth(): Promise<SystemHealth> {
  if (USE_MOCK) {
    return simulateLatency(
      {
        ...mockSystemHealth,
        checkedAt: new Date().toISOString(),
        providers: mockSystemHealth.providers.map((p) => ({
          ...p,
          lastCheckedAt: new Date().toISOString(),
        })),
      },
      220
    );
  }
  return apiRequest<SystemHealth>('/health');
}
