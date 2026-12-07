import { useLoaderData, useLocation, useRouteLoaderData } from 'react-router';
import { DecantGuide, Testimonials, WhyUs } from '../components/home/Columns.jsx';
import { Families } from '../components/home/Families.jsx';
import { Hero } from '../components/home/Hero.jsx';
import { Collections, Faq } from '../components/home/Index.jsx';
import { Marquee } from '../components/home/Marquee.jsx';
import { Newsletter } from '../components/home/Newsletter.jsx';
import { ProductChapter } from '../components/home/ProductChapter.jsx';
import { Story } from '../components/home/Story.jsx';
import { localeFromPath } from '../i18n/index.js';
import { load } from '../lib/api.js';
import { faqJsonLd } from '../lib/jsonLd.js';

export async function homeLoader({ request }) {
  const lang = localeFromPath(new URL(request.url).pathname);
  return load('/home', { request, params: { lang } });
}

export function homeMeta(content, { settings, origin }) {
  const sameAs = Object.values(settings.social).filter(Boolean);
  const questions = content.sections.find((s) => s.type === 'faq')?.data.items ?? [];
  const site = { '@context': 'https://schema.org', name: settings.storeName, url: origin };
  return {
    title: content.seo.title || settings.seo.defaultTitle,
    absoluteTitle: true,
    description: content.seo.description,
    image: content.seo.ogImage || content.sections.find((s) => s.type === 'hero')?.image?.url,
    noindex: content.seo.noindex,
    jsonLd: [
      { ...site, '@type': 'Organization', ...(sameAs.length && { sameAs }) },
      { ...site, '@type': 'WebSite' },
      ...(questions.length ? [faqJsonLd(questions)] : []),
    ],
  };
}

// Sections outside the chapter numbering.
const COVER = { hero: Hero, marquee: Marquee, newsletter: Newsletter };
const CHAPTERS = {
  featured: ProductChapter,
  bestsellers: ProductChapter,
  women: ProductChapter,
  men: ProductChapter,
  miniatures: ProductChapter,
  families: Families,
  story: Story,
  decant_guide: DecantGuide,
  collections: Collections,
  why_us: WhyUs,
  testimonials: Testimonials,
  faq: Faq,
};

export function Home() {
  const { sections } = useLoaderData();
  const { settings } = useRouteLoaderData('root');
  const lang = localeFromPath(useLocation().pathname);
  let number = 0;
  let light = 0;
  return sections.map((section) => {
    const Cover = COVER[section.type];
    if (Cover) {
      return <Cover key={section.type} section={section} lang={lang} storeName={settings.storeName} />;
    }
    const Component = CHAPTERS[section.type];
    if (!Component) return null;
    number += 1;
    // Pages alternate ivory and beige; the story is always the dark one.
    const tone = section.type === 'story' ? 'charcoal' : ['ivory', 'beige'][light++ % 2];
    return <Component key={section.type} section={section} lang={lang} number={number} tone={tone} />;
  });
}
