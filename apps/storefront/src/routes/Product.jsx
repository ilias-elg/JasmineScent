import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, useLocation } from 'react-router';
import { Gallery } from '../components/product/Gallery.jsx';
import { ProductCard } from '../components/product/ProductCard.jsx';
import { SizeSelector } from '../components/product/SizeSelector.jsx';
import { Button } from '../components/ui/Button.jsx';
import { localeFromPath } from '../i18n/index.js';
import { load } from '../lib/api.js';
import { cart } from '../lib/cart.js';

export async function productLoader({ request, params }) {
  const lang = localeFromPath(new URL(request.url).pathname);
  const [data, home] = await Promise.all([
    load(`/products/${params.slug}`, { request, params: { lang } }),
    load('/content/home', { request, params: { lang } }),
  ]);
  const guide = home.sections.find((s) => s.type === 'decant_guide');
  return { ...data, guide: data.product.type === 'decant' ? (guide ?? null) : null };
}

const summary = (text) => {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 158 ? `${clean.slice(0, 155).trimEnd()}…` : clean;
};

export function productMeta({ product }, { origin, settings, lang }) {
  const path = `/${lang}/produits/${product.slug}`;
  const url = new URL(path, origin).href;
  const description = product.seo.description || summary(product.shortDescription || product.description);
  const crumbs = [
    [settings.storeName, `/${lang}`],
    ...(product.brand ? [[product.brand.name, `/${lang}/marques/${product.brand.slug}`]] : []),
    [product.name, path],
  ];
  return {
    title: product.seo.title || product.name,
    description,
    image: product.seo.ogImage || product.image?.url,
    noindex: product.seo.noindex,
    type: 'product',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        url,
        ...(description && { description }),
        ...(product.images.length && { image: product.images.map((i) => new URL(i.url, origin).href) }),
        ...(product.brand && { brand: { '@type': 'Brand', name: product.brand.name } }),
        offers: product.variants.map((v) => ({
          '@type': 'Offer',
          name: v.label,
          price: (v.priceCents / 100).toFixed(2),
          priceCurrency: 'MAD',
          availability: `https://schema.org/${v.inStock ? 'InStock' : 'OutOfStock'}`,
          url,
        })),
        ...(product.rating && {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: product.rating.average,
            reviewCount: product.rating.count,
          },
        }),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map(([name, to], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name,
          item: new URL(to, origin).href,
        })),
      },
    ],
  };
}

function Heading({ children }) {
  return <h2 className="mb-8 border-t border-ivory/30 pt-5 text-4xl italic sm:text-5xl">{children}</h2>;
}

/** Top, heart and base notes, widening downwards like the pyramid perfumers draw. */
function Notes({ notes }) {
  const { t } = useTranslation();
  const tiers = ['top', 'heart', 'base'].filter((tier) => notes[tier].length);
  if (!tiers.length) return null;
  const widths = { top: 'sm:w-1/2', heart: 'sm:w-3/4', base: 'sm:w-full' };
  return (
    <section>
      <Heading>{t('notesTitle')}</Heading>
      <dl className="flex flex-col items-center">
        {tiers.map((tier) => (
          <div key={tier} className={`w-full border-b border-gold py-6 text-center ${widths[tier]}`}>
            <dt className="label mb-2 text-gold-ink">{t(`notes.${tier}`)}</dt>
            <dd className="font-display text-2xl sm:text-3xl">{notes[tier].join(' · ')}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function ProductPage({ product, related, guide }) {
  const { t } = useTranslation();
  const lang = localeFromPath(useLocation().pathname);
  const available = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [selected, setSelected] = useState(available?.id);

  const facts = [
    ['family', product.family],
    ['audience', product.gender && t(`genders.${product.gender}`)],
    ['concentration', product.concentration && t(`concentrations.${product.concentration}`)],
    ['year', product.launchYear],
    ['perfumers', product.perfumers.join(', ')],
  ].filter(([, value]) => value);

  return (
    <article className="container-maison pt-6 pb-20">
      <nav aria-label={t('breadcrumb')} className="label border-b border-ivory/30 pb-3">
        <ol className="flex flex-wrap gap-x-3">
          <li>
            <Link to={`/${lang}/collections`}>{t('collections')}</Link>
          </li>
          {product.brand && (
            <li>
              <span aria-hidden="true">/ </span>
              <Link to={`/${lang}/marques/${product.brand.slug}`}>{product.brand.name}</Link>
            </li>
          )}
        </ol>
      </nav>

      <div className="mt-8 grid gap-x-14 gap-y-10 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <Gallery images={product.images} name={product.name} product={product} />
        </div>
        <div className="lg:sticky lg:top-32 lg:col-span-5 lg:self-start">
          {product.brand && <p className="label text-gold-ink">{product.brand.name}</p>}
          <h1 className="mt-3 text-5xl leading-[0.98] sm:text-6xl">{product.name}</h1>
          {product.shortDescription && <p className="mt-5 text-lg text-smoke">{product.shortDescription}</p>}
          <div className="mt-8">
            <SizeSelector variants={product.variants} selected={selected} onSelect={setSelected} />
          </div>
          <Button
            className="mt-5 w-full"
            disabled={!product.inStock}
            onClick={() => cart.add({ productId: product.id, variantId: selected, quantity: 1 })}
          >
            {t(product.inStock ? 'addToCart' : 'soldOut')}
          </Button>
          {facts.length > 0 && (
            <dl className="mt-10 border-b border-ivory/30">
              {facts.map(([key, value]) => (
                <div key={key} className="flex justify-between gap-6 border-t border-ivory/30 py-3">
                  <dt className="label text-smoke">{t(`facts.${key}`)}</dt>
                  <dd className="text-end font-display text-xl">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      <div className="mx-auto mt-24 max-w-3xl space-y-20">
        <Notes notes={product.notes} />
        {product.description && (
          <section>
            <Heading>{t('about')}</Heading>
            <div className="space-y-4 text-lg leading-relaxed whitespace-pre-line text-smoke">
              {product.description}
            </div>
          </section>
        )}
        {guide?.data.items?.length > 0 && (
          <section>
            <Heading>{guide.title}</Heading>
            <ul className="grid gap-6 sm:grid-cols-3">
              {guide.data.items.map((item) => (
                <li key={item.size}>
                  <p className="font-display text-6xl">{item.size}</p>
                  <h3 className="mt-2 text-2xl italic">{item.title}</h3>
                  <p className="mt-1 text-smoke">{item.text}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        {product.faq.length > 0 && (
          <section>
            <Heading>{t('faqTitle')}</Heading>
            {product.faq.map((item) => (
              <details key={item.question} className="border-b border-ivory/30">
                <summary className="cursor-pointer py-4 font-display text-2xl">{item.question}</summary>
                <p className="pb-4 text-smoke">{item.answer}</p>
              </details>
            ))}
          </section>
        )}
      </div>

      {related.length > 0 && (
        <section className="mt-24">
          <Heading>{t('related')}</Heading>
          <ul className="grid grid-cols-2 gap-x-5 gap-y-14 lg:grid-cols-4 lg:gap-x-10">
            {related.slice(0, 4).map((item) => (
              <li key={item.id}>
                <ProductCard product={item} lang={lang} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export function Product() {
  const data = useLoaderData();
  // Keyed, so moving to a related product starts with its own default size.
  return <ProductPage key={data.product.id} {...data} />;
}
