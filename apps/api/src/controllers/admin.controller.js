import {
  adminListSchema,
  foldText,
  objectIdSchema,
  orderUpdateSchema,
  productInputSchema,
  slugify,
} from '@jasmina/shared';
import { z } from 'zod';
import { Brand, Category, Collection, NewsletterSubscriber, Order, Product, User } from '../models/index.js';
import { saveProduct } from '../services/adminProducts.js';
import { updateOrder } from '../services/orders.js';
import { HttpError } from '../utils/errors.js';

const PAGE = 25;
const LOW_STOCK = 3;
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Matches a typed phone number: a local "06…" is stored as "+2126…". */
const phonePattern = (q) => {
  const digits = q.replace(/\D/g, '').replace(/^0/, '');
  return digits.length >= 4 ? new RegExp(digits) : null;
};
const idOf = (req) => objectIdSchema.parse(req.params.id);
const paged = (items, total, page) => ({ items, total, page, pages: Math.ceil(total / PAGE) });

const orderRow = (order) => ({
  id: String(order._id),
  number: order.number,
  createdAt: order.createdAt,
  status: order.status,
  paymentStatus: order.paymentStatus,
  customer: order.customer,
  city: order.shippingAddress.city,
  totalCents: order.totalCents,
});

export async function getStats(_req, res) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [byStatus, month, recent, lowStock, products, placeholders, subscribers] = await Promise.all([
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { createdAt: { $gte: since }, status: { $nin: ['cancelled', 'returned'] } } },
      { $group: { _id: null, count: { $sum: 1 }, totalCents: { $sum: '$totalCents' } } },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(6).lean(),
    Product.aggregate([
      { $match: { active: true } },
      { $unwind: '$variants' },
      { $match: { 'variants.active': true, 'variants.stock': { $lte: LOW_STOCK } } },
      { $sort: { 'variants.stock': 1, name: 1 } },
      { $limit: 12 },
      { $project: { name: 1, label: '$variants.label', stock: '$variants.stock' } },
    ]),
    Product.countDocuments({ active: true }),
    Product.countDocuments({ 'variants.stockIsPlaceholder': true }),
    NewsletterSubscriber.countDocuments(),
  ]);
  res.json({
    byStatus: Object.fromEntries(byStatus.map((row) => [row._id, row.count])),
    month: { count: month[0]?.count ?? 0, totalCents: month[0]?.totalCents ?? 0 },
    recent: recent.map(orderRow),
    lowStock: lowStock.map((row) => ({
      id: String(row._id),
      name: row.name,
      label: row.label,
      stock: row.stock,
    })),
    products,
    placeholders,
    subscribers,
  });
}

export async function listOrders(req, res) {
  const { q, status, page } = adminListSchema.parse(req.query);
  const filter = { ...(status && { status }) };
  if (q) {
    const text = new RegExp(escapeRegex(q), 'i');
    const phone = phonePattern(q);
    filter.$or = [
      { number: text },
      { 'customer.fullName': text },
      { 'customer.email': text },
      ...(phone ? [{ 'customer.phone': phone }] : []),
    ];
  }
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE)
      .limit(PAGE)
      .lean(),
    Order.countDocuments(filter),
  ]);
  res.json(paged(orders.map(orderRow), total, page));
}

const orderDetail = (order) => ({
  ...orderRow(order),
  shippingAddress: order.shippingAddress,
  items: order.items,
  subtotalCents: order.subtotalCents,
  shippingCents: order.shippingCents,
  discountCents: order.discountCents,
  couponCode: order.couponCode ?? '',
  paymentMethod: order.paymentMethod,
  history: order.statusHistory,
});

export async function getOrder(req, res) {
  const order = await Order.findById(idOf(req)).lean();
  if (!order) throw new HttpError(404, 'order_not_found', 'Commande introuvable');
  res.json(orderDetail(order));
}

export async function patchOrder(req, res) {
  const order = await updateOrder(idOf(req), orderUpdateSchema.parse(req.body), { userId: req.user._id });
  res.json(orderDetail(order.toObject()));
}

export async function listAdminProducts(req, res) {
  const { q, page } = adminListSchema.parse(req.query);
  const words = q ? foldText(q).split(' ').filter(Boolean) : [];
  const filter = words.length ? { $and: words.map((w) => ({ searchText: { $regex: escapeRegex(w) } })) } : {};
  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * PAGE)
      .limit(PAGE)
      .lean(),
    Product.countDocuments(filter),
  ]);
  res.json(
    paged(
      products.map((p) => ({
        id: String(p._id),
        name: p.name,
        brandName: p.brandName,
        image: p.images[0]?.url ?? null,
        minPriceCents: p.minPriceCents,
        stock: p.variants.reduce((sum, v) => sum + (v.active ? v.stock : 0), 0),
        placeholder: p.variants.some((v) => v.stockIsPlaceholder),
        active: p.active,
        featured: p.featured,
      })),
      total,
      page,
    ),
  );
}

export async function getAdminProduct(req, res) {
  const product = await Product.findById(idOf(req)).lean();
  if (!product) throw new HttpError(404, 'product_not_found', 'Produit introuvable');
  const collections = await Collection.find({ products: product._id }, { _id: 1 }).lean();
  const text = (value) => ({ fr: value?.fr ?? '', ar: value?.ar ?? '', en: value?.en ?? '' });
  // Exactly the shape the editor sends back.
  res.json({
    name: product.name,
    slug: product.slug,
    brandId: product.brand ? String(product.brand) : null,
    categoryId: product.category ? String(product.category) : null,
    collectionIds: collections.map((c) => String(c._id)),
    gender: product.gender ?? null,
    type: product.type,
    concentration: product.concentration ?? null,
    family: product.family,
    familyKeys: product.familyKeys,
    notes: { top: product.notes.top, heart: product.notes.heart, base: product.notes.base },
    launchYear: product.launchYear ?? null,
    perfumers: product.perfumers,
    shortDescription: text(product.shortDescription),
    description: text(product.description),
    images: product.images.map(({ url, alt, width, height, publicId, sourceUrl }) => ({
      url,
      alt: text(alt),
      width,
      height,
      publicId,
      sourceUrl,
    })),
    variants: product.variants.map((v) => ({
      id: String(v._id),
      label: v.label,
      sizeMl: v.sizeMl ?? null,
      priceCents: v.priceCents,
      compareAtPriceCents: v.compareAtPriceCents ?? null,
      stock: v.stock,
      previousStock: v.stock,
      active: v.active,
    })),
    featured: product.featured,
    active: product.active,
    seo: {
      title: text(product.seo?.title),
      description: text(product.seo?.description),
      noindex: Boolean(product.seo?.noindex),
    },
  });
}

export async function createProduct(req, res) {
  const product = await saveProduct(productInputSchema.parse(req.body));
  res.status(201).json({ id: String(product._id) });
}

export async function updateProduct(req, res) {
  const product = await saveProduct(productInputSchema.parse(req.body), idOf(req));
  res.json({ id: String(product._id) });
}

/** The lists the product editor offers. */
export async function getOptions(_req, res) {
  const pick = async (Model) =>
    (await Model.find({}, { name: 1 }).collation({ locale: 'fr' }).sort({ name: 1 }).lean()).map((d) => ({
      id: String(d._id),
      name: typeof d.name === 'string' ? d.name : d.name.fr,
    }));
  const [brands, categories, collections] = await Promise.all([
    pick(Brand),
    pick(Category),
    pick(Collection),
  ]);
  res.json({ brands, categories, collections });
}

export async function createBrand(req, res) {
  const { name } = z.strictObject({ name: z.string().trim().min(2).max(100) }).parse(req.body);
  const brand = await Brand.create({ name, slug: slugify(name) });
  res.status(201).json({ id: String(brand._id), name: brand.name });
}

/** Buyers grouped by phone, which every order has; signed-in accounts are marked. */
export async function listCustomers(req, res) {
  const { q, page } = adminListSchema.parse(req.query);
  const match = q ? new RegExp(escapeRegex(q), 'i') : null;
  const phone = q ? phonePattern(q) : null;
  const [result] = await Order.aggregate([
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: '$customer.phone',
        name: { $first: '$customer.fullName' },
        email: { $max: '$customer.email' },
        city: { $first: '$shippingAddress.city' },
        orders: { $sum: 1 },
        spentCents: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, '$totalCents', 0] } },
        lastOrderAt: { $first: '$createdAt' },
        user: { $max: '$user' },
      },
    },
    ...(match
      ? [{ $match: { $or: [{ name: match }, { email: match }, { _id: phone ?? match }, { city: match }] } }]
      : []),
    { $sort: { lastOrderAt: -1 } },
    { $facet: { items: [{ $skip: (page - 1) * PAGE }, { $limit: PAGE }], count: [{ $count: 'total' }] } },
  ]);
  const accounts = await User.countDocuments();
  res.json({
    ...paged(
      result.items.map(({ _id, user, ...row }) => ({ phone: _id, ...row, hasAccount: Boolean(user) })),
      result.count[0]?.total ?? 0,
      page,
    ),
    accounts,
  });
}
