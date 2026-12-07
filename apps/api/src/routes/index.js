import { Router } from 'express';
import { createAuthGuards } from '../middleware/auth.js';
import { createSessions } from '../services/auth.js';
import { getHealth } from '../controllers/health.controller.js';
import { createAuthRouter } from './auth.routes.js';
import { createCatalogRouter } from './catalog.routes.js';
import { createCheckoutRouter } from './checkout.routes.js';
import { createStoreRouter } from './store.routes.js';

export function createApiRouter(env) {
  const router = Router();
  const sessions = createSessions(env);
  const guards = createAuthGuards(env, sessions);
  router.get('/health', getHealth);
  router.use(createCatalogRouter());
  router.use(createStoreRouter());
  router.use(createCheckoutRouter(guards));
  router.use(createAuthRouter(env, sessions, guards));
  return router;
}
