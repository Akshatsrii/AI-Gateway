import { apiRequest, simulateLatency, USE_MOCK } from './client';
import { mockApiKeys } from './mockData';
import type {
  ApiKeyItem,
  CreateApiKeyRequest,
  CreateApiKeyResponse,
  UpdateApiKeyRequest,
} from '../types';

let inMemoryKeys: ApiKeyItem[] = mockApiKeys.map((k) => ({ ...k }));

function generateRandomKey(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let body = '';
  for (let i = 0; i < 28; i += 1) {
    body += chars[Math.floor(Math.random() * chars.length)];
  }
  return `agw_live_${body}`;
}

export async function fetchApiKeys(): Promise<ApiKeyItem[]> {
  if (USE_MOCK) {
    return simulateLatency(
      inMemoryKeys.map((k) => ({ ...k })),
      220
    );
  }
  return apiRequest<ApiKeyItem[]>('/admin/keys');
}

export async function createApiKey(payload: CreateApiKeyRequest): Promise<CreateApiKeyResponse> {
  if (USE_MOCK) {
    const plainTextKey = generateRandomKey();
    const item: ApiKeyItem = {
      id: `key_${Math.random().toString(36).slice(2, 10)}`,
      name: payload.name.trim(),
      keyPrefix: `${plainTextKey.slice(0, 13)}...${plainTextKey.slice(-4)}`,
      rateLimitPerMin: payload.rateLimitPerMin,
      active: true,
      requestsToday: 0,
      lastUsedAt: null,
      createdAt: new Date().toISOString(),
    };
    inMemoryKeys = [item, ...inMemoryKeys];
    return simulateLatency({ item, plainTextKey }, 320);
  }
  return apiRequest<CreateApiKeyResponse>('/admin/keys', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateApiKey(
  id: string,
  payload: UpdateApiKeyRequest
): Promise<ApiKeyItem> {
  if (USE_MOCK) {
    const idx = inMemoryKeys.findIndex((k) => k.id === id);
    if (idx === -1) throw new Error('API key not found.');
    const updated: ApiKeyItem = { ...inMemoryKeys[idx], ...payload };
    inMemoryKeys = inMemoryKeys.map((k, i) => (i === idx ? updated : k));
    return simulateLatency({ ...updated }, 240);
  }
  return apiRequest<ApiKeyItem>(`/admin/keys/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
