import { existsSync } from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { API_ROOT } from './config/env.js';
import { sameOrigin } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { sanitizeBody } from './middleware/sanitize.js';
import { createApiRouter } from './routes/index.js';
import { uploadsDir } from './services/uploads.js';

export function createApp(env) {
  const app = express();
  app.disable('x-powered-by');
  // Render and the Vercel rewrite sit in front of the API in production.
  if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  const allowed = new Set([env.FRONTEND_URL, env.ADMIN_URL].map((u) => new URL(u).origin));
  app.use(cors({ origin: (origin, done) => done(null, !origin || allowed.has(origin)), credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(sameOrigin(allowed));
  app.use(sanitizeBody);

  // Imported store photos, until they are uploaded to Cloudinary.
  const seedImages = path.join(API_ROOT, 'seed-images');
  if (existsSync(seedImages)) app.use('/api/media/seed', express.static(seedImages, { maxAge: '1d' }));

  app.use('/api/media/uploads', express.static(uploadsDir(env), { maxAge: '1d' }));

  app.use('/api', apiLimiter(env.SSR_SECRET), createApiRouter(env));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
