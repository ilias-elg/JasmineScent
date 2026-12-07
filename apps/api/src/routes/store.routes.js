import { Router } from 'express';
import { getContent, getHome, getSettings } from '../controllers/store.controller.js';
import { sendMessage } from '../controllers/contact.controller.js';
import { getSeo } from '../controllers/seo.controller.js';
import { subscribe } from '../controllers/newsletter.controller.js';
import { publicCache } from '../middleware/cache.js';
import { strictLimiter } from '../middleware/rateLimit.js';

export function createStoreRouter() {
  const router = Router();
  router.get('/settings', publicCache, getSettings);
  router.get('/home', publicCache, getHome);
  router.get('/seo', publicCache, getSeo);
  router.post('/contact', strictLimiter(), sendMessage);
  router.post('/newsletter', strictLimiter(), subscribe);
  router.get('/content/:key', publicCache, getContent);
  return router;
}
