// Public shapes. Anything not listed here (stock counts, SKUs, import data) stays on the server.

/** Largest quantity of one size in one order; also caps the stock figure we reveal. */
export const MAX_QUANTITY = 20;

export const localize = (value, lang) => value?.[lang] || value?.fr || '';

/** CMS links are written for French; visitors of another language stay in theirs. */
export const localHref = (href, lang) => (href ?? '').replace(/^\/fr(?=[/?#]|$)/, `/${lang}`);

export const toImage = (image, lang) =>
  image?.url
    ? { url: image.url, alt: localize(image.alt, lang), width: image.width, height: image.height }
    : null;

const toSeo = (seo, lang) => ({
  title: localize(seo?.title, lang),
  description: localize(seo?.description, lang),
  ogImage: seo?.ogImage || null,
  noindex: Boolean(seo?.noindex),
});

const toRef = (doc, lang) =>
  doc?.slug
    ? { slug: doc.slug, name: typeof doc.name === 'string' ? doc.name : localize(doc.name, lang) }
    : null;

const toVariant = (v) => ({
  id: String(v._id),
  label: v.label,
  sizeMl: v.sizeMl ?? null,
  priceCents: v.priceCents,
  compareAtPriceCents: v.compareAtPriceCents ?? null,
  pricePerMlCents: v.sizeMl ? Math.round(v.priceCents / v.sizeMl) : null,
  inStock: v.stock > 0,
  maxQuantity: Math.min(v.stock, MAX_QUANTITY),
});

const activeVariants = (product) => product.variants.filter((v) => v.active).map(toVariant);

/** For grids. `product.brand` must be populated. */
export function toProductCard(product, lang) {
  const variants = activeVariants(product);
  return {
    id: String(product._id),
    slug: product.slug,
    name: product.name,
    brand: toRef(product.brand, lang),
    gender: product.gender ?? null,
    type: product.type,
    concentration: product.concentration ?? null,
    image: toImage(product.images?.[0], lang),
    hoverImage: toImage(product.images?.[1], lang),
    minPriceCents: product.minPriceCents,
    maxPriceCents: product.maxPriceCents,
    inStock: product.inStock,
    onSale: variants.some((v) => v.compareAtPriceCents > v.priceCents),
    featured: product.featured,
    variants,
  };
}

export function toProductDetail(product, lang) {
  return {
    ...toProductCard(product, lang),
    category: toRef(product.category, lang),
    images: product.images.map((image) => toImage(image, lang)),
    shortDescription: localize(product.shortDescription, lang),
    description: localize(product.description, lang),
    family: product.family,
    familyKeys: product.familyKeys,
    notes: { top: product.notes.top, heart: product.notes.heart, base: product.notes.base },
    launchYear: product.launchYear ?? null,
    perfumers: product.perfumers,
    faq: product.faq.map((f) => ({
      question: localize(f.question, lang),
      answer: localize(f.answer, lang),
    })),
    rating: product.ratingCount ? { average: product.ratingAverage, count: product.ratingCount } : null,
    seo: toSeo(product.seo, lang),
    updatedAt: product.updatedAt,
  };
}

/** Brands, categories and collections. */
export const toGroup = (doc, lang) => ({
  ...toRef(doc, lang),
  description: localize(doc.description, lang),
  image: toImage(doc.image, lang),
  seo: toSeo(doc.seo, lang),
  updatedAt: doc.updatedAt,
});
