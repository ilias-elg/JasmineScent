import { Router } from 'express';
import { getContent, getHome, getSettings } from '../controllers/store.controller.js';
import { subscribe } from '../controllers/newsletter.controller.js';
import { publicCache } from '../middleware/cache.js';
import { strictLimiter } from '../middleware/rateLimit.js';

export function createStoreRouter() {
  const router = Router();
  router.get('/settings', publicCache, getSettings);
  router.get('/home', publicCache, getHome);
  router.post('/newsletter', strictLimiter(), subscribe);
  router.get('/content/:key', publicCache, getContent);
  return router;
}
