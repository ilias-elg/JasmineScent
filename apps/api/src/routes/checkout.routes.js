import { Router } from 'express';
import { createOrder, quote } from '../controllers/checkout.controller.js';
import { strictLimiter } from '../middleware/rateLimit.js';

export function createCheckoutRouter() {
  const router = Router();
  router.post('/cart/quote', quote);
  router.post('/orders', strictLimiter(), createOrder);
  return router;
}
