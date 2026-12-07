// A stand-in for the catalog API, for a hosted preview without a database. It answers from the snapshot
// with the same shapes and filter rules. Delete once the preview has a real API behind it.
import { foldText, shippingFee } from '@jasmina/shared';

const list = (value) => (value ? String(value).split(',') : []);

export function createPreviewApi(data) {
  const cards = new Map(
    data.products.map((product) => [
      product.slug,
      {
        ...product,
        words: foldText(
          [product.name, product.brand?.name, product.family, ...Object.values(product.notes).flat()].join(
            ' ',
          ),
        ),
      },
    ]),
  );
  const pick = (slugs) => slugs.map((slug) => cards.get(slug));
  const group = (kind, slug) => data[kind].find((g) => g.slug === slug);

  const tests = {
    brand: (p, q) => !q.brand || list(q.brand).includes(p.brand?.slug),
    gender: (p, q) => !q.gender || list(q.gender).includes(p.gender),
    type: (p, q) => !q.type || list(q.type).includes(p.type),
    family: (p, q) => !q.family || list(q.family).some((f) => p.familyKeys.includes(f)),
    available: (p, q) => q.available !== 'true' || p.inStock,
    price: (p, q) =>
      p.variants.some(
        (v) =>
          v.priceCents >= (q.minPrice ?? 0) * 100 && v.priceCents <= (q.maxPrice ?? Number.MAX_VALUE) * 100,
      ),
  };
  const matches = (p, q, skip) => Object.entries(tests).every(([name, test]) => name === skip || test(p, q));

  /** What the page is about, before anything ticked in the filter panel. */
  function base(q) {
    const slugs = q.collection
      ? (group('collections', q.collection)?.productSlugs ?? [])
      : data.order.featured;
    const words = q.q ? foldText(q.q).split(' ').filter(Boolean) : [];
    if (q.q && !words.length) return [];
    return pick(slugs).filter((p) => words.every((word) => p.words.includes(word)));
  }

  function products(q) {
    const found = base(q).filter((p) => matches(p, q));
    const by = {
      price_asc: (a, b) => a.minPriceCents - b.minPriceCents,
      price_desc: (a, b) => b.minPriceCents - a.minPriceCents,
      name: (a, b) => a.name.localeCompare(b.name, 'fr'),
      newest: (a, b) => data.order.newest.indexOf(a.slug) - data.order.newest.indexOf(b.slug),
    }[q.sort];
    if (by) found.sort(by);
    // Sold-out products always come last.
    found.sort((a, b) => Number(b.inStock) - Number(a.inStock));
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(60, Number(q.limit) || 24);
    return {
      page,
      limit,
      total: found.length,
      pages: Math.ceil(found.length / limit),
      items: found.slice((page - 1) * limit, page * limit),
    };
  }

  function facets(q) {
    const all = base(q);
    const count = (name, values) => {
      const counts = new Map();
      for (const p of all.filter((item) => matches(item, q, name))) {
        for (const value of values(p).filter(Boolean)) counts.set(value, (counts.get(value) ?? 0) + 1);
      }
      return [...counts].map(([value, n]) => ({ value, count: n })).sort((a, b) => b.count - a.count);
    };
    const prices = all
      .filter((p) => matches(p, q, 'price'))
      .flatMap((p) => p.variants.map((v) => v.priceCents));
    return {
      brand: count('brand', (p) => [p.brand?.slug])
        .map((row) => ({ ...row, label: group('brands', row.value)?.name ?? row.value }))
        .sort((a, b) => a.label.localeCompare(b.label, 'fr')),
      gender: count('gender', (p) => [p.gender]),
      type: count('type', (p) => [p.type]),
      family: count('family', (p) => p.familyKeys),
      price: {
        minCents: prices.length ? Math.min(...prices) : 0,
        maxCents: prices.length ? Math.max(...prices) : 0,
      },
      available: all.filter((p) => matches(p, q, 'available') && p.inStock).length,
    };
  }

  /** The same sums as the server, from snapshot prices. Coupons need the database. */
  function quote({ items = [], city, couponCode }) {
    const lines = items.map((item) => {
      const product = data.products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!variant) return { ...item, issue: 'unavailable', unitPriceCents: 0, lineTotalCents: 0 };
      const issue = !variant.inStock
        ? 'sold_out'
        : variant.maxQuantity < item.quantity
          ? 'insufficient'
          : null;
      return {
        ...item,
        issue,
        maxQuantity: variant.maxQuantity,
        slug: product.slug,
        name: product.name,
        brandName: product.brand?.name ?? '',
        variantLabel: variant.label,
        image: product.image,
        unitPriceCents: variant.priceCents,
        lineTotalCents: issue ? 0 : variant.priceCents * item.quantity,
      };
    });
    const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
    const { shipping } = data.pages['/settings'];
    const shippingCents = subtotalCents ? shippingFee(shipping, city, subtotalCents) : 0;
    return {
      lines,
      coupon: couponCode ? { code: couponCode, problem: 'unknown' } : null,
      subtotalCents,
      discountCents: 0,
      shippingCents,
      totalCents: subtotalCents + shippingCents,
      ready: lines.every((line) => !line.issue),
    };
  }

  /** Returns the answer to a GET, or null when there is none. */
  function answer(path, params = {}) {
    // Axios leaves the colon of "page:about" as it is; a browser may not.
    const known = data.pages[decodeURIComponent(path)];
    if (known) return known;
    // Nobody can sign in to a preview.
    if (path === '/auth/me') return { user: null };
    if (path === '/auth/providers') return { google: false };
    if (path === '/products') return products(params);
    if (path === '/products/facets') return facets(params);
    const [, kind, slug] = path.split('/');
    if (kind === 'products' && cards.has(slug)) {
      return { product: cards.get(slug), related: pick(data.related[slug]) };
    }
    if (kind === 'collections' || kind === 'brands') return group(kind, slug) ?? null;
    return null;
  }
  return { answer, quote };
}
