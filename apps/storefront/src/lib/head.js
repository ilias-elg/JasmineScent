// Title, meta tags and structured data. A route declares `handle.meta(data, context)`; the server writes
// the result into <head>, and the browser updates it on navigation.
import { createI18n, localeFromPath } from '../i18n/index.js';

const escape = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const absolute = (url, origin) => (url ? new URL(url, origin).href : null);

export function buildHead(matches, loaderData, { origin, pathname, status = 200 }) {
  const settings = loaderData?.root?.settings;
  // Server matches carry `route`; client matches (useMatches) carry `handle` and `id` directly.
  const entries = matches.map((m) => m.route ?? m);
  const route = entries.reverse().find((r) => r.handle?.meta);
  const lang = localeFromPath(pathname);
  const context = { settings, origin, lang, t: createI18n(lang).getFixedT(lang) };
  const page = status === 200 ? (route?.handle.meta(loaderData?.[route.id], context) ?? {}) : {};

  const storeName = settings?.storeName ?? '';
  const template = settings?.seo.titleTemplate ?? '%s';
  let title = settings?.seo.defaultTitle ?? storeName;
  if (page.title) title = page.absoluteTitle ? page.title : template.replace('%s', page.title);
  const description = page.description || settings?.seo.defaultDescription || '';
  const canonical = absolute(page.canonical ?? pathname, origin);
  const image = absolute(page.image ?? settings?.seo.ogImage, origin);
  const noindex = status !== 200 || page.noindex;

  const meta = [
    ['name', 'description', description],
    ['name', 'robots', noindex ? 'noindex' : 'index,follow,max-image-preview:large'],
    ['property', 'og:site_name', storeName],
    ['property', 'og:type', page.type ?? 'website'],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['property', 'og:url', canonical],
    ['property', 'og:image', image],
    ['name', 'twitter:card', image ? 'summary_large_image' : 'summary'],
    ['name', 'google-site-verification', settings?.seo.googleVerification],
    ['name', 'msvalidate.01', settings?.seo.bingVerification],
  ].filter(([, , content]) => content);

  // The same page in each open language, for search engines.
  const languages = settings?.languages ?? [];
  const inLanguage = (code) => canonical.replace(new RegExp(`/${lang}(?=[/?]|$)`), `/${code}`);
  const alternates =
    noindex || languages.length < 2
      ? []
      : [...languages.map((code) => [code, inLanguage(code)]), ['x-default', inLanguage('fr')]];

  return {
    alternates,
    title,
    meta,
    canonical: noindex ? null : canonical,
    jsonLd: status === 200 ? (page.jsonLd ?? []) : [],
  };
}

const jsonScript = (block) =>
  `<script type="application/ld+json" data-head>${JSON.stringify(block).replace(/</g, '\\u003c')}</script>`;

export function renderHead(matches, loaderData, context) {
  const { title, meta, canonical, jsonLd, alternates } = buildHead(matches, loaderData, context);
  return [
    `<title>${escape(title)}</title>`,
    ...meta.map(([key, name, content]) => `<meta ${key}="${name}" content="${escape(content)}" data-head />`),
    canonical && `<link rel="canonical" href="${escape(canonical)}" data-head />`,
    ...alternates.map(
      ([code, href]) => `<link rel="alternate" hreflang="${code}" href="${escape(href)}" data-head />`,
    ),
    ...jsonLd.map(jsonScript),
  ]
    .filter(Boolean)
    .join('\n    ');
}

export function applyHead({ title, meta, canonical, jsonLd, alternates }) {
  document.title = title;
  document.head.querySelectorAll('[data-head]').forEach((node) => node.remove());
  const add = (tag, attributes, text) => {
    const node = document.createElement(tag);
    Object.entries({ ...attributes, 'data-head': '' }).forEach(([k, v]) => node.setAttribute(k, v));
    if (text) node.textContent = text;
    document.head.appendChild(node);
  };
  meta.forEach(([key, name, content]) => add('meta', { [key]: name, content }));
  if (canonical) add('link', { rel: 'canonical', href: canonical });
  alternates.forEach(([hreflang, href]) => add('link', { rel: 'alternate', hreflang, href }));
  jsonLd.forEach((block) => add('script', { type: 'application/ld+json' }, JSON.stringify(block)));
}
