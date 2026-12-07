import { Brand, Collection, Content, Product, StoreSettings } from '../models/index.js';

/** Everything a sitemap, robots.txt and llms.txt are made of. The storefront does the writing. */
export async function getSeo(_req, res) {
  const [settings, products, collections, brandIds, pages] = await Promise.all([
    StoreSettings.getCurrent().lean(),
    Product.find({ active: true, 'seo.noindex': { $ne: true } }, { slug: 1, name: 1, updatedAt: 1 })
      .sort({ name: 1 })
      .lean(),
    Collection.find({ active: true, 'seo.noindex': { $ne: true } }, { slug: 1, name: 1 })
      .sort({ position: 1 })
      .lean(),
    Product.distinct('brand', { active: true }),
    Content.find(
      { kind: { $in: ['page', 'faq'] }, published: true, 'seo.noindex': { $ne: true } },
      { key: 1, title: 1, updatedAt: 1 },
    )
      .sort({ key: 1 })
      .lean(),
  ]);
  const brands = await Brand.find({ _id: { $in: brandIds }, active: true }, { slug: 1, name: 1 })
    .sort({ name: 1 })
    .lean();
  res.json({
    storeName: settings?.storeName ?? '',
    description: settings?.seo?.defaultDescription?.fr ?? '',
    languages: settings?.languages?.length ? settings.languages : ['fr'],
    aiCrawlers: (settings?.seo?.aiCrawlers ?? []).map(({ agent, allow }) => ({ agent, allow })),
    products: products.map((p) => ({ slug: p.slug, name: p.name, updatedAt: p.updatedAt })),
    collections: collections.map((c) => ({ slug: c.slug, name: c.name.fr })),
    brands: brands.map(({ slug, name }) => ({ slug, name })),
    pages: pages.map((p) => ({
      slug: p.key.replace(/^page:/, ''),
      title: p.title?.fr ?? '',
      updatedAt: p.updatedAt,
    })),
  });
}
