// Turns Shopify's public product feed into our catalog shape. Pure functions.
// Rule: a field that cannot be read from the data stays empty. Nothing is guessed.
import { slugify, toCents } from '@jasmina/shared';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', eacute: 'é' };

export function htmlToText(html = '') {
  return html
    .replace(/<br\s*\/?>|<\/(p|li|div|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match)
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

// Brand names recognised when they are written in a title or description.
const BRANDS = [
  ['Afnan'],
  ['Azzaro'],
  ['Burberry'],
  ['Carolina Herrera'],
  ['Chanel'],
  ['Dior'],
  ['Dolce&Gabbana', 'Dolce & Gabbana'],
  ['Gissah'],
  ['Giorgio Armani', 'Emporio Armani'],
  ['Givenchy'],
  ['Gucci'],
  ['Guerlain'],
  ['Hermès', "d'Hermes", 'Hermes'],
  ['Hugo Boss'],
  ['Ibraheem AlQurashi'],
  ['Jean Paul Gaultier'],
  ['Jimmy Choo'],
  ['Lancôme'],
  ['Mancera'],
  ['Max Mara'],
  ['Montblanc'],
  ['Mugler'],
  ['Narciso Rodriguez'],
  ['Prada'],
  ['Rabanne', 'Paco Rabanne'],
  ['Valentino'],
  ['Yves Saint Laurent', 'YSL'],
  ['Zara'],
];

const fold = (text) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ');

export function findBrand(text) {
  const haystack = fold(text);
  const found = BRANDS.find((names) =>
    names.some((name) =>
      new RegExp(`(^|[^a-z])${fold(name).replace(/[&]/g, '\\&')}($|[^a-z])`).test(haystack),
    ),
  );
  return found?.[0];
}

const FAMILY_WORDS = [
  [/floral/, 'floral'],
  [/oriental|ambr/, 'oriental'],
  [/boise/, 'woody'],
  [/frais|aquatique|agrume|hesperide|marin/, 'fresh'],
  [/gourmand/, 'gourmand'],
  [/fruit/, 'fruity'],
  [/chypre/, 'chypre'],
  [/aromatique|fougere/, 'aromatic'],
  [/epice/, 'spicy'],
  [/musqu/, 'musky'],
];

export const familyKeys = (family) =>
  FAMILY_WORDS.filter(([pattern]) => pattern.test(fold(family))).map(([, key]) => key);

const splitList = (value) =>
  value
    ? value
        .split(/,\s*|\s+et\s+/)
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

function noteList(text, level) {
  const match = text.match(new RegExp(`(?:la note|les notes) de ${level} (?:est|sont) ([^;.\\n]+)`, 'i'));
  return splitList(match?.[1]);
}

const GENDER_WORDS = { femme: 'women', homme: 'men', 'homme et femme': 'unisex', 'femme et homme': 'unisex' };

/** Reads the sentence form "X de Brand est un parfum <famille> pour femme. ..." and its follow-ups. */
export function parseDescription(text) {
  const intro = text.match(
    /^.* de (.+?) est un parfum\s*(.*?)\s*pour (homme et femme|femme et homme|femme|homme)\s*\./i,
  );
  const year = text.match(/a été lancée? en (\d{4})/i);
  const perfumers =
    text.match(/a été créée? par ([^.\n]+)\./i) ?? text.match(/Le nez derrière ce parfum est ([^.\n]+)\./i);
  return {
    brand: intro ? intro[1].trim() : undefined,
    family: intro?.[2]?.trim() ?? '',
    gender: intro ? GENDER_WORDS[intro[3].toLowerCase()] : undefined,
    launchYear: year ? Number(year[1]) : undefined,
    perfumers: splitList(perfumers?.[1]),
    notes: {
      top: noteList(text, 'tête'),
      heart: noteList(text, 'c(?:oe|œ)ur'),
      base: noteList(text, 'fond'),
    },
  };
}

export function inferGender({ title, description, parsed, collectionHandle }) {
  if (parsed.gender) return parsed.gender;
  const head = fold(title);
  if (/pour femme et (pour )?homme|pour homme et (pour )?femme/.test(head)) return 'unisex';
  if (/pour femme/.test(head)) return 'women';
  if (/pour homme|(^| )homme($| )/.test(head)) return 'men';
  if (collectionHandle === 'parfums-femme') return 'women';
  if (collectionHandle === 'parfums-homme') return 'men';
  const body = fold(description);
  if (/pour les femmes et les hommes/.test(body)) return 'unisex';
  if (/parfum feminin/.test(body)) return 'women';
  if (/parfum masculin/.test(body)) return 'men';
  return undefined;
}

export function concentrationOf(title) {
  const t = fold(title);
  if (/\belixir\b/.test(t)) return 'elixir';
  if (/\bedp\b|eau de parfum/.test(t)) return 'edp';
  if (/\bedt\b|eau de toilette/.test(t)) return 'edt';
  if (/(absolu|extrait) de parfum\b/.test(t)) return 'parfum';
  return undefined;
}

export const TYPE_BY_COLLECTION = {
  'parfums-femme': 'decant',
  'parfums-homme': 'decant',
  miniatures: 'miniature',
  'packs-pour-femme': 'pack',
  'soin-de-corps': 'body_care',
};

export const CATEGORY_BY_TYPE = {
  decant: { slug: 'decants', name: 'Décants' },
  miniature: { slug: 'miniatures', name: 'Miniatures authentiques' },
  pack: { slug: 'packs', name: 'Packs' },
  body_care: { slug: 'soin-du-corps', name: 'Soin du corps' },
  full_bottle: { slug: 'flacons', name: 'Flacons' },
};

const sizesIn = (text) =>
  [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*ml\b/gi)].map((m) => Number(m[1].replace(',', '.')));

function variantLabel(variant, title, type) {
  const fromOption = sizesIn(variant.title ?? '');
  const fromTitle = sizesIn(title);
  const size = fromOption[0] ?? (fromTitle.length === 1 ? fromTitle[0] : undefined);
  if (size !== undefined) return { label: `${String(size).replace('.', ',')} ml`, sizeMl: size };
  if (type === 'pack') return { label: 'Pack' };
  if (fromTitle.length > 1) return { label: 'Coffret' };
  return { label: 'Unité' };
}

function parseVariant(variant, title, type) {
  const priceCents = toCents(variant.price);
  const compareAt = toCents(variant.compare_at_price);
  return {
    externalId: String(variant.id),
    ...variantLabel(variant, title, type),
    priceCents,
    // A "crossed-out" price below the selling price is a data entry mistake; drop it.
    ...(compareAt > priceCents && { compareAtPriceCents: compareAt }),
    available: Boolean(variant.available),
  };
}

const extensionOf = (src) =>
  new URL(src).pathname.match(/\.(jpe?g|png|webp|gif|avif)$/i)?.[1].toLowerCase() ?? 'jpg';

export function parseProduct(product, collectionHandle) {
  const name = product.title.replace(/\s+/g, ' ').trim();
  const description = htmlToText(product.body_html ?? '');
  const parsed = parseDescription(description);
  const type = TYPE_BY_COLLECTION[collectionHandle] ?? 'decant';
  // Shopify's auto handles ("sans-titre-4sept...") make poor URLs.
  const slug = slugify(product.handle.startsWith('sans-titre') ? name : product.handle);
  const brand =
    type === 'pack'
      ? undefined
      : ((parsed.brand && (findBrand(parsed.brand) ?? parsed.brand)) ??
        findBrand(name) ??
        findBrand(description.split('\n')[0] ?? ''));

  return {
    externalId: String(product.id),
    handle: product.handle,
    slug,
    publishedAt: product.published_at ?? product.created_at,
    name,
    brand,
    type,
    gender: inferGender({ title: name, description, parsed, collectionHandle }),
    concentration: concentrationOf(name),
    family: parsed.family,
    familyKeys: familyKeys(parsed.family),
    notes: parsed.notes,
    launchYear: parsed.launchYear,
    perfumers: parsed.perfumers,
    description,
    images: (product.images ?? []).map((image, index) => ({
      sourceUrl: image.src,
      file: `products/${slug}/${index + 1}-${image.id}.${extensionOf(image.src)}`,
      width: image.width,
      height: image.height,
    })),
    variants: product.variants.map((variant) => parseVariant(variant, name, type)),
  };
}

/**
 * @param products          products.json entries
 * @param collections       collections.json entries
 * @param membership        { [collectionHandle]: product[] } from each collection's products.json
 */
export function buildCatalog(products, collections, membership) {
  const collectionOf = new Map();
  for (const [handle, members] of Object.entries(membership)) {
    for (const member of members) {
      // The first typed collection wins.
      if (!collectionOf.has(member.id) && TYPE_BY_COLLECTION[handle]) collectionOf.set(member.id, handle);
    }
  }
  const parsed = products.map((p) => parseProduct(p, collectionOf.get(p.id)));
  const slugById = new Map(parsed.map((p) => [p.externalId, p.slug]));
  if (new Set(slugById.values()).size !== parsed.length) throw new Error('Two products share a slug');

  const brands = [...new Set(parsed.map((p) => p.brand).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'fr'))
    .map((name) => ({ name, slug: slugify(name) }));

  return {
    brands,
    categories: [...new Set(parsed.map((p) => p.type))].map((type) => CATEGORY_BY_TYPE[type]),
    collections: collections.map((c, position) => ({
      slug: slugify(c.handle),
      name: c.title.replace(/\s+/g, ' ').trim(),
      description: htmlToText(c.description ?? ''),
      position,
      ...(c.image?.src && {
        image: {
          sourceUrl: c.image.src,
          file: `collections/${slugify(c.handle)}.${extensionOf(c.image.src)}`,
        },
      }),
      productSlugs: (membership[c.handle] ?? []).map((p) => slugById.get(String(p.id))).filter(Boolean),
    })),
    products: parsed,
  };
}
