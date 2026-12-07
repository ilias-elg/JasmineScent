// robots.txt, sitemap.xml and llms.txt, written from what the shop holds right now.
import { api } from './api.js';

const PRIVATE = ['compte', 'panier', 'commande', 'recherche'];
const xml = (value) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function robots({ aiCrawlers, languages }, origin) {
  const closed = ['/api/', ...languages.flatMap((lang) => PRIVATE.map((path) => `/${lang}/${path}`))];
  // A named robot follows only its own group, so the private paths are repeated for it.
  const group = (agent, allow) =>
    [`User-agent: ${agent}`, ...(allow ? closed.map((path) => `Disallow: ${path}`) : ['Disallow: /'])].join(
      '\n',
    );
  return [
    group('*', true),
    ...aiCrawlers.map(({ agent, allow }) => group(agent, allow)),
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n\n');
}

function sitemap({ products, collections, brands, pages, languages }, origin) {
  const entries = [
    [''],
    ['/collections'],
    ...collections.map((c) => [`/collections/${c.slug}`]),
    ...brands.map((b) => [`/marques/${b.slug}`]),
    ...products.map((p) => [`/produits/${p.slug}`, p.updatedAt]),
    ...pages.map((p) => [`/pages/${p.slug}`, p.updatedAt]),
  ];
  const urls = languages.flatMap((lang) =>
    entries.map(([path, updatedAt]) => {
      const date = updatedAt ? `<lastmod>${updatedAt.slice(0, 10)}</lastmod>` : '';
      return `  <url><loc>${xml(`${origin}/${lang}${path}`)}</loc>${date}</url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
}

/** A plain-language map of the shop for AI assistants (llmstxt.org). */
function llms({ storeName, description, products, collections, pages }, origin) {
  const list = (title, items, path) =>
    items.length
      ? [`## ${title}`, ...items.map((i) => `- [${i.name ?? i.title}](${origin}/fr/${path}/${i.slug})`)].join(
          '\n',
        )
      : '';
  return [
    `# ${storeName}`,
    description && `> ${description}`,
    'Prix en dirhams marocains (DH). Paiement à la livraison.',
    list('Collections', collections, 'collections'),
    list('Parfums', products, 'produits'),
    list('Informations', pages, 'pages'),
    '',
  ]
    .filter((block) => block !== false && block !== undefined)
    .join('\n\n');
}

export const CRAWLER_FILES = {
  '/robots.txt': [robots, 'text/plain'],
  '/sitemap.xml': [sitemap, 'application/xml'],
  '/llms.txt': [llms, 'text/plain'],
};

export async function crawlerFile(pathname, origin) {
  const [write, type] = CRAWLER_FILES[pathname];
  try {
    const { data } = await api.get('/seo');
    return { status: 200, type, body: write(data, new URL(origin).origin) };
  } catch {
    // Better "try again later" than an empty answer a robot would believe.
    return { status: 503, type: 'text/plain', body: 'Indisponible' };
  }
}
