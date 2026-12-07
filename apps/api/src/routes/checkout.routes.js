import { Router } from 'express';
import { createOrder, quote } from '../controllers/checkout.controller.js';
import { strictLimiter } from '../middleware/rateLimit.js';

export function createCheckoutRouter(guards) {
  const router = Router();
  router.post('/cart/quote', quote);
  // A signed-in buyer finds the order in their account; guests need not sign in.
  router.post('/orders', strictLimiter(), guards.optionalUser, createOrder);
  return router;
}
