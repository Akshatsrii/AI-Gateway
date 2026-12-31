import { apiRequest, simulateLatency, USE_MOCK } from './client';
import { mockSummaryByPeriod, mockTimeseriesByPeriod } from './mockData';
import type { StatsSummary, TimeseriesPoint } from '../types';

export async function fetchStatsSummary(days = 7): Promise<StatsSummary> {
  if (USE_MOCK) {
    const summary = mockSummaryByPeriod[days] ?? mockSummaryByPeriod[7];
    return simulateLatency({ ...summary }, 260);
  }
  return apiRequest<StatsSummary>(`/admin/stats/summary?days=${days}`);
}

export async function fetchStatsTimeseries(days = 7): Promise<TimeseriesPoint[]> {
  if (USE_MOCK) {
    const series = mockTimeseriesByPeriod[days] ?? mockTimeseriesByPeriod[7];
    return simulateLatency(series.map((p) => ({ ...p })), 300);
  }
  return apiRequest<TimeseriesPoint[]>(`/admin/stats/timeseries?days=${days}`);
}
