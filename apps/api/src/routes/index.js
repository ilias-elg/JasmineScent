import { Router } from 'express';
import { getHealth } from '../controllers/health.controller.js';
import { createCatalogRouter } from './catalog.routes.js';

export function createApiRouter() {
  const router = Router();
  router.get('/health', getHealth);
  router.use(createCatalogRouter());
  return router;
}
