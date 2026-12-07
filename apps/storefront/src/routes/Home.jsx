import { useLoaderData } from 'react-router';
import { Button } from '../components/ui/Button.jsx';
import { localeFromPath } from '../i18n/index.js';
import { load } from '../lib/api.js';

export async function homeLoader({ request }) {
  const lang = localeFromPath(new URL(request.url).pathname);
  return load('/content/home', { request, params: { lang } });
}

export function homeMeta(content, { settings, origin }) {
  const sameAs = Object.values(settings.social).filter(Boolean);
  const site = { '@context': 'https://schema.org', name: settings.storeName, url: origin };
  return {
    title: content.seo.title || settings.seo.defaultTitle,
    absoluteTitle: true,
    description: content.seo.description,
    image: content.seo.ogImage,
    noindex: content.seo.noindex,
    jsonLd: [
      { ...site, '@type': 'Organization', ...(sameAs.length && { sameAs }) },
      { ...site, '@type': 'WebSite' },
    ],
  };
}

// The opening section only. The full set of homepage sections is milestone 5.
export function Home() {
  const { sections } = useLoaderData();
  const hero = sections.find((s) => s.type === 'hero');
  if (!hero) return null;
  return (
    <section className="bg-beige">
      <div className="container-maison flex min-h-[70vh] flex-col justify-center py-24">
        {hero.eyebrow && <p className="label mb-6 text-gold-ink">{hero.eyebrow}</p>}
        <h1 className="max-w-4xl text-6xl leading-[0.98] sm:text-8xl">{hero.title}</h1>
        {hero.text && <p className="mt-8 max-w-lg text-lg text-smoke">{hero.text}</p>}
        {hero.ctaLabel && hero.ctaHref && (
          <Button to={hero.ctaHref} className="mt-10 self-start">
            {hero.ctaLabel}
          </Button>
        )}
      </div>
    </section>
  );
}
