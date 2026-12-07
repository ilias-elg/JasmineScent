import { Router } from 'express';
import {
  brandHandlers,
  categoryHandlers,
  collectionHandlers,
  getProduct,
  listProductFacets,
  listProducts,
} from '../controllers/catalog.controller.js';
import { publicCache } from '../middleware/cache.js';

export function createCatalogRouter() {
  const router = Router();
  router.get('/products', publicCache, listProducts);
  router.get('/products/facets', publicCache, listProductFacets);
  router.get('/products/:slug', publicCache, getProduct);
  const groups = { brands: brandHandlers, categories: categoryHandlers, collections: collectionHandlers };
  for (const [path, handlers] of Object.entries(groups)) {
    router.get(`/${path}`, publicCache, handlers.list);
    router.get(`/${path}/:slug`, publicCache, handlers.get);
  }
  return router;
}
