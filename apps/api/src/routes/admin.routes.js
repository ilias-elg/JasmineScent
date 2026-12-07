import express, { Router } from 'express';
import * as admin from '../controllers/admin.controller.js';
import { saveLocalImage, signUpload } from '../services/uploads.js';

export function createAdminRouter(env, guards) {
  const router = Router();
  // Everything below needs a signed-in address from ADMIN_EMAILS.
  router.use(guards.requireAdmin, (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  router.get('/stats', admin.getStats);
  router.get('/orders', admin.listOrders);
  router.get('/orders/:id', admin.getOrder);
  router.patch('/orders/:id', admin.patchOrder);
  router.get('/products', admin.listAdminProducts);
  router.post('/products', admin.createProduct);
  router.get('/products/:id', admin.getAdminProduct);
  router.put('/products/:id', admin.updateProduct);
  router.get('/options', admin.getOptions);
  router.post('/brands', admin.createBrand);
  router.get('/customers', admin.listCustomers);
  router.post('/uploads/sign', (_req, res) => res.json(signUpload(env)));
  router.post('/uploads/local', express.raw({ type: 'image/*', limit: '5mb' }), async (req, res) =>
    res.status(201).json(await saveLocalImage(env, req.body)),
  );
  return router;
}
