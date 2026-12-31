import { apiRequest, simulateLatency, USE_MOCK } from './client';
import type { LoginRequest, LoginResponse } from '../types';

export async function loginAdmin(payload: LoginRequest): Promise<LoginResponse> {
  if (USE_MOCK) {
    if (!payload.email.trim() || !payload.password.trim()) {
      throw new Error('Email aur password dono required hain.');
    }
    if (payload.password.length < 4) {
      throw new Error('Invalid credentials. Demo ke liye koi bhi password (4+ chars) use karein.');
    }
    return simulateLatency(
      {
        token: `mock_jwt_${Date.now()}`,
        user: {
          id: 'admin_01',
          email: payload.email.trim(),
          name: payload.email.includes('saloni') ? 'Saloni' : 'Akshat Srivastava',
          role: 'admin',
        },
      },
      380
    );
  }

  return apiRequest<LoginResponse>('/admin/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
