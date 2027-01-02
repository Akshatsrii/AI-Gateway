import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { healthRouter } from './routes/health.js';

export function createApp(): express.Express {
  const app = express();

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: allowedOrigins.length === 1 && allowedOrigins[0] === '*' ? true : allowedOrigins,
      credentials: true,
    })
  );

  // Enforce request size limit (Security rule)
  app.use(express.json({ limit: '256kb' }));

  // Request metadata logger (never logs prompt text)
  app.use((req, res, next) => {
    const startedAt = Date.now();
    res.on('finish', () => {
      if (env.NODE_ENV !== 'test') {
        const latencyMs = Date.now() - startedAt;
        console.log(`[http] ${req.method} ${req.originalUrl} ${res.statusCode} ${latencyMs}ms`);
      }
    });
    next();
  });

  app.use(healthRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
