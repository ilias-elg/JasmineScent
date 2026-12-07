import { Router } from 'express';
import { getContent, getSettings } from '../controllers/store.controller.js';
import { publicCache } from '../middleware/cache.js';

export function createStoreRouter() {
  const router = Router();
  router.get('/settings', publicCache, getSettings);
  router.get('/content/:key', publicCache, getContent);
  return router;
}
