// The home page: CMS sections, each completed with the catalog data it shows.
import { FAMILY_KEYS, LOCALES } from '@jasmina/shared';
import { Brand, Collection, Product } from '../models/index.js';
import { localHref, localize, toImage, toProductCard } from '../utils/serialize.js';
import { searchProducts } from './productSearch.js';

const GRID = 4;
const COLLECTION_SECTIONS = ['women', 'men', 'miniatures'];

/** Section data is free-form: any `{ fr, ar, en }` object inside it is reduced to one language. */
export function localizeDeep(value, lang) {
  if (Array.isArray(value)) return value.map((item) => localizeDeep(item, lang));
  if (!value || typeof value !== 'object') return value;
  const keys = Object.keys(value);
  if (keys.length && keys.every((k) => LOCALES.includes(k))) return localize(value, lang);
  return Object.fromEntries(keys.map((k) => [k, localizeDeep(value[k], lang)]));
}

async function products(filter, lang) {
  const found = await searchProducts({ page: 1, limit: GRID, ...filter });
  return found.items.map((item) => toProductCard(item, lang));
}

/** An image set on the section wins; otherwise the cover of the collection it names. */
async function sectionImage(data, lang) {
  if (data.image?.url) return toImage(data.image, lang);
  if (!data.collection) return null;
  const collection = await Collection.findOne({ slug: String(data.collection), active: true }).lean();
  return toImage(collection?.image, lang);
}

const resolvers = {
  hero: async ({ data, lang }) => ({ image: await sectionImage(data, lang) }),
  story: async ({ data, lang }) => ({ image: await sectionImage(data, lang) }),

  async marquee() {
    const ids = await Product.distinct('brand', { active: true });
    const brands = await Brand.find({ _id: { $in: ids }, active: true }, { name: 1, slug: 1 })
      .collation({ locale: 'fr' })
      .sort({ name: 1 })
      .lean();
    return brands.length ? { brands: brands.map(({ name, slug }) => ({ name, slug })) } : null;
  },

  async collections({ lang }) {
    const found = await Collection.find({ active: true }).sort({ position: 1 }).lean();
    if (!found.length) return null;
    return {
      collections: found.map((c) => ({
        slug: c.slug,
        name: localize(c.name, lang),
        image: toImage(c.image, lang),
        count: c.products.length,
      })),
    };
  },

  async featured({ lang }) {
    let items = await products({ featured: true }, lang);
    // Until the owner picks favourites, the latest arrivals stand in.
    if (!items.length) items = await products({ sort: 'newest' }, lang);
    return items.length ? { products: items } : null;
  },

  // Only real sales make a best seller.
  async bestsellers({ lang }) {
    const found = await searchProducts({ page: 1, limit: GRID, sort: 'bestsellers' });
    const best = found.items.filter((p) => p.salesCount > 0).map((p) => toProductCard(p, lang));
    return best.length ? { products: best } : null;
  },

  async families({ lang }) {
    const rows = await Product.aggregate([
      { $match: { active: true } },
      { $unwind: '$familyKeys' },
      { $sort: { inStock: -1, publishedAt: -1, _id: 1 } },
      { $group: { _id: '$familyKeys', count: { $sum: 1 }, images: { $push: { $first: '$images' } } } },
    ]);
    // Most represented first, and each tile gets a photo no other tile uses.
    rows.sort((a, b) => b.count - a.count || FAMILY_KEYS.indexOf(a._id) - FAMILY_KEYS.indexOf(b._id));
    const used = new Set();
    const families = rows.map(({ _id, count, images }) => {
      const image = images.find((i) => i?.url && !used.has(i.url)) ?? images[0];
      used.add(image?.url);
      return { key: _id, count, image: toImage(image, lang) };
    });
    return families.length ? { families } : null;
  },

  testimonials: async ({ data }) => (data.items?.length ? {} : null),
  faq: async ({ data }) => (data.items?.length ? {} : null),
};

for (const type of COLLECTION_SECTIONS) {
  resolvers[type] = async ({ data, lang }) => {
    const items = data.collection ? await products({ collection: String(data.collection) }, lang) : [];
    return items.length ? { products: items } : null;
  };
}

/** Sections with nothing to show are left out rather than rendered empty. */
export async function resolveSections(sections, lang) {
  const enabled = sections.filter((s) => s.enabled).sort((a, b) => a.position - b.position);
  const resolved = await Promise.all(
    enabled.map(async (section) => {
      const data = section.data ?? {};
      const extra = resolvers[section.type] ? await resolvers[section.type]({ data, lang }) : {};
      if (!extra) return null;
      return {
        type: section.type,
        eyebrow: localize(section.eyebrow, lang),
        title: localize(section.title, lang),
        text: localize(section.text, lang),
        ctaLabel: localize(section.ctaLabel, lang),
        ctaHref: localHref(section.ctaHref, lang),
        data: localizeDeep(data, lang),
        ...extra,
      };
    }),
  );
  return resolved.filter(Boolean);
}
