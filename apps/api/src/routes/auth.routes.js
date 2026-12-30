import { Router } from 'express';
import { listMyOrders, updateProfile } from '../controllers/account.controller.js';
import { createAuthHandlers } from '../controllers/auth.controller.js';
import { strictLimiter } from '../middleware/rateLimit.js';

export function createAuthRouter(env, sessions, guards) {
  const router = Router();
  const auth = createAuthHandlers(env, sessions);
  const limit = strictLimiter();
  router.get('/auth/providers', auth.providers);
  router.get('/auth/google', limit, auth.google.start);
  router.get('/auth/google/callback', limit, auth.google.callback);
  router.get('/auth/github', limit, auth.github.start);
  router.get('/auth/github/callback', limit, auth.github.callback);
  router.post('/auth/register', limit, auth.register);
  router.post('/auth/login', limit, auth.login);
  router.get('/auth/me', guards.optionalUser, auth.me);
  router.post('/auth/logout', auth.logout);
  router.get('/account/orders', guards.requireUser, listMyOrders);
  router.put('/account/profile', guards.requireUser, updateProfile);
  return router;
}
