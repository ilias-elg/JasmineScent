// Product listing: filters, search ranking, sorting, pagination and filter counts.
import { foldText, toCents } from '@jasmina/shared';
import { Brand, Category, Collection, Product } from '../models/index.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tokensOf = (q) => (q ? foldText(q).split(' ').filter(Boolean).slice(0, 8) : []);

/** Turns slugs into ids. An unknown slug matches nothing rather than being ignored. */
async function resolveContext(query) {
  const [brands, category, collection] = await Promise.all([
    query.brand?.length ? Brand.find({ slug: { $in: query.brand }, active: true }, { _id: 1 }).lean() : null,
    query.category ? Category.findOne({ slug: query.category, active: true }, { _id: 1 }).lean() : null,
    query.collection
      ? Collection.findOne({ slug: query.collection, active: true }, { products: 1 }).lean()
      : null,
  ]);
  return { brands, category, collection };
}

function buildFilters(query, { brands, category, collection }) {
  // `base` is what the page is about; `drawer` is what the shopper ticks on top of it.
  const base = [{ active: true }];
  if (query.category) base.push({ category: category?._id ?? null });
  if (query.collection) base.push({ _id: { $in: collection?.products ?? [] } });
  if (query.featured !== undefined) base.push({ featured: query.featured });
  const tokens = tokensOf(query.q);
  for (const token of tokens) base.push({ searchText: { $regex: escapeRegex(token) } });
  // A query made only of punctuation matches nothing.
  if (query.q && !tokens.length) base.push({ _id: null });

  const drawer = {};
  if (brands) drawer.brand = { brand: { $in: brands.map((b) => b._id) } };
  if (query.gender?.length) drawer.gender = { gender: { $in: query.gender } };
  if (query.type?.length) drawer.type = { type: { $in: query.type } };
  if (query.family?.length) drawer.family = { familyKeys: { $in: query.family } };
  if (query.available) drawer.available = { inStock: true };
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceCents = {
      ...(query.minPrice !== undefined && { $gte: toCents(query.minPrice) }),
      ...(query.maxPrice !== undefined && { $lte: toCents(query.maxPrice) }),
    };
    drawer.price = { variants: { $elemMatch: { active: true, priceCents } } };
  }
  return { base, drawer, tokens };
}

const match = (clauses) => ({ $match: clauses.length ? { $and: clauses } : {} });

const SORTS = {
  featured: { featured: -1, salesCount: -1, publishedAt: -1 },
  bestsellers: { salesCount: -1, publishedAt: -1 },
  newest: { publishedAt: -1 },
  price_asc: { minPriceCents: 1 },
  price_desc: { minPriceCents: -1 },
  name: { name: 1 },
};

/** Sold-out products always come last, whatever the chosen order. */
function sortStages(sort, { tokens, collection }) {
  if (sort === 'relevance' && tokens.length) {
    const score = tokens.map((token) => ({
      $cond: [{ $regexMatch: { input: '$searchName', regex: escapeRegex(token) } }, 1, 0],
    }));
    return [
      { $addFields: { _score: { $add: score } } },
      { $sort: { inStock: -1, _score: -1, salesCount: -1, _id: 1 } },
    ];
  }
  // Inside a collection, "featured" means the order the owner arranged.
  if (sort === 'featured' && collection) {
    return [
      { $addFields: { _position: { $indexOfArray: [collection.products, '$_id'] } } },
      { $sort: { inStock: -1, _position: 1 } },
    ];
  }
  return [{ $sort: { inStock: -1, ...(SORTS[sort] ?? SORTS.featured), _id: 1 } }];
}

export async function searchProducts(query) {
  const context = await resolveContext(query);
  const { base, drawer, tokens } = buildFilters(query, context);
  const sort = query.sort ?? (tokens.length ? 'relevance' : 'featured');
  const [result] = await Product.aggregate([
    match([...base, ...Object.values(drawer)]),
    {
      $facet: {
        items: [
          ...sortStages(sort, { tokens, collection: context.collection }),
          { $skip: (query.page - 1) * query.limit },
          { $limit: query.limit },
        ],
        count: [{ $count: 'total' }],
      },
    },
  ]).collation({ locale: 'fr', strength: 1 });

  const items = await Product.populate(result.items, { path: 'brand', select: 'name slug' });
  const total = result.count[0]?.total ?? 0;
  return { items, total, page: query.page, limit: query.limit, pages: Math.ceil(total / query.limit), sort };
}

/** Counts for the filter drawer. Each group ignores its own selection, so choices can be widened. */
export async function productFacets(query) {
  const context = await resolveContext(query);
  const { base, drawer } = buildFilters(query, context);
  const without = (name) =>
    match(
      Object.entries(drawer)
        .filter(([key]) => key !== name)
        .map(([, clause]) => clause),
    );
  const countBy = (field) => [{ $group: { _id: `$${field}`, count: { $sum: 1 } } }];

  const [result] = await Product.aggregate([
    match(base),
    {
      $facet: {
        brand: [without('brand'), ...countBy('brand')],
        gender: [without('gender'), ...countBy('gender')],
        type: [without('type'), ...countBy('type')],
        family: [without('family'), { $unwind: '$familyKeys' }, ...countBy('familyKeys')],
        price: [
          without('price'),
          { $unwind: '$variants' },
          { $match: { 'variants.active': true } },
          {
            $group: {
              _id: null,
              min: { $min: '$variants.priceCents' },
              max: { $max: '$variants.priceCents' },
            },
          },
        ],
        available: [without('available'), { $match: { inStock: true } }, { $count: 'count' }],
      },
    },
  ]);

  const brands = await Brand.find({ _id: { $in: result.brand.map((b) => b._id) }, active: true })
    .collation({ locale: 'fr' })
    .sort({ name: 1 })
    .lean();
  const brandCounts = new Map(result.brand.map((b) => [String(b._id), b.count]));
  const values = (rows) =>
    rows
      .filter((r) => r._id)
      .map((r) => ({ value: r._id, count: r.count }))
      .sort((a, b) => b.count - a.count);

  return {
    brand: brands.map((b) => ({ value: b.slug, label: b.name, count: brandCounts.get(String(b._id)) })),
    gender: values(result.gender),
    type: values(result.type),
    family: values(result.family),
    price: { minCents: result.price[0]?.min ?? 0, maxCents: result.price[0]?.max ?? 0 },
    available: result.available[0]?.count ?? 0,
  };
}

/** Up to `limit` other products sharing the brand, a family or the audience, closest first. */
export async function relatedProducts(product, limit = 8) {
  const brand = product.brand?._id ?? null;
  const related = await Product.aggregate([
    { $match: { active: true, _id: { $ne: product._id } } },
    {
      $addFields: {
        _score: {
          $add: [
            { $cond: [{ $and: [{ $ne: [brand, null] }, { $eq: ['$brand', brand] }] }, 4, 0] },
            { $multiply: [2, { $size: { $setIntersection: ['$familyKeys', [...product.familyKeys]] } }] },
            { $cond: [{ $eq: ['$gender', product.gender ?? ''] }, 1, 0] },
            { $cond: [{ $eq: ['$type', product.type] }, 1, 0] },
          ],
        },
      },
    },
    { $match: { _score: { $gt: 0 } } },
    { $sort: { inStock: -1, _score: -1, salesCount: -1, _id: 1 } },
    { $limit: limit },
  ]);
  return Product.populate(related, { path: 'brand', select: 'name slug' });
}
