import { localeSchema, productQuerySchema } from '@jasmina/shared';
import { Brand, Category, Collection, Product } from '../models/index.js';
import { productFacets, relatedProducts, searchProducts } from '../services/productSearch.js';
import { HttpError } from '../utils/errors.js';
import { toGroup, toProductCard, toProductDetail } from '../utils/serialize.js';

const langOf = (req) => localeSchema.parse(req.query.lang);

export async function listProducts(req, res) {
  const query = productQuerySchema.parse(req.query);
  const { items, ...page } = await searchProducts(query);
  res.json({ ...page, items: items.map((p) => toProductCard(p, query.lang)) });
}

export async function listProductFacets(req, res) {
  res.json(await productFacets(productQuerySchema.parse(req.query)));
}

export async function getProduct(req, res) {
  const product = await Product.findOne({ slug: String(req.params.slug), active: true })
    .populate('brand', 'name slug')
    .populate('category', 'name slug');
  if (!product) throw new HttpError(404, 'product_not_found', 'Produit introuvable');
  const lang = langOf(req);
  const related = await relatedProducts(product);
  res.json({
    product: toProductDetail(product, lang),
    related: related.map((p) => toProductCard(p, lang)),
  });
}

/** List and detail handlers shared by brands, categories and collections. */
function groupHandlers(Model, label) {
  return {
    async list(req, res) {
      const lang = langOf(req);
      const docs = await Model.find({ active: true }, { products: 0 })
        .collation({ locale: 'fr' })
        .sort({ position: 1, name: 1 });
      res.json({ items: docs.map((d) => toGroup(d, lang)) });
    },
    async get(req, res) {
      const doc = await Model.findOne({ slug: String(req.params.slug), active: true }, { products: 0 });
      if (!doc) throw new HttpError(404, `${label}_not_found`, 'Page introuvable');
      res.json(toGroup(doc, langOf(req)));
    },
  };
}

export const brandHandlers = groupHandlers(Brand, 'brand');
export const categoryHandlers = groupHandlers(Category, 'category');
export const collectionHandlers = groupHandlers(Collection, 'collection');
