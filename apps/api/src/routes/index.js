import { Router } from 'express';
import { getHealth } from '../controllers/health.controller.js';
import { createCatalogRouter } from './catalog.routes.js';
import { createCheckoutRouter } from './checkout.routes.js';
import { createStoreRouter } from './store.routes.js';

export function createApiRouter() {
  const router = Router();
  router.get('/health', getHealth);
  router.use(createCatalogRouter());
  router.use(createStoreRouter());
  router.use(createCheckoutRouter());
  return router;
}
