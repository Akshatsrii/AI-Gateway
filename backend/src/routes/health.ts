import { Router } from 'express';

export const healthRouter = Router();

/**
 * Basic gateway liveness endpoint (Day 2 skeleton).
 * Postgres, Redis, and provider circuit-breaker probes will plug in here.
 */
healthRouter.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    uptimeSeconds: Math.floor(process.uptime()),
    version: '0.1.0',
    checkedAt: new Date().toISOString(),
  });
});
