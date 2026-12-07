import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ProductCard } from '../product/ProductCard.jsx';
import { Chapter } from '../ui/Chapter.jsx';
import { Reveal } from '../ui/Reveal.jsx';

/** A text-only tile set among the photographs. */
function Note({ text, className = '' }) {
  if (!text) return null;
  return (
    <div className={`flex flex-col justify-between border-t border-charcoal pt-4 ${className}`}>
      <p className="font-display text-2xl leading-snug italic sm:text-3xl">{text}</p>
      <span aria-hidden="true" className="mt-6 font-display text-6xl leading-none text-gold">
        &#8258;
      </span>
    </div>
  );
}

const card = (product, lang, props) => (
  <ProductCard key={product.id} product={product} lang={lang} {...props} />
);

// Three irregular grids, so neighbouring chapters never look alike.
const layouts = {
  // One large plate, a text tile and three small ones.
  lead: ({ products: [first, ...rest], lang, text }) => (
    <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4 lg:gap-x-10">
      <div className="col-span-2 lg:row-span-2">{card(first, lang, { large: true })}</div>
      <Note text={text} />
      {rest.map((product) => card(product, lang))}
    </div>
  ),
  stagger: ({ products, lang, text }) => (
    <>
      <Note text={text} className="mb-12 max-w-xl lg:ms-[25%]" />
      <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4 lg:gap-x-10 lg:pb-16">
        {products.map((product, i) => (
          <div key={product.id} className={i % 2 ? 'lg:translate-y-16' : ''}>
            {card(product, lang)}
          </div>
        ))}
      </div>
    </>
  ),
  split: ({ products, lang, text }) => (
    <div className="grid gap-x-10 gap-y-12 lg:grid-cols-12">
      <Note text={text} className="lg:sticky lg:top-32 lg:col-span-4 lg:self-start" />
      <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:col-span-7 lg:col-start-6 lg:gap-x-10">
        {products.map((product) => card(product, lang))}
      </div>
    </div>
  ),
};

export const LAYOUTS = {
  featured: 'lead',
  bestsellers: 'stagger',
  women: 'stagger',
  men: 'split',
  miniatures: 'lead',
};

export function ProductChapter({ section, lang, number, tone }) {
  const { t } = useTranslation();
  const collection = section.data.collection;
  const href =
    section.ctaHref || (collection ? `/${lang}/collections/${collection}` : `/${lang}/collections`);
  const Layout = layouts[LAYOUTS[section.type]];
  return (
    <Chapter
      number={number}
      tone={tone}
      eyebrow={section.eyebrow}
      title={section.title}
      action={
        <Link to={href} className="border-b border-current">
          {section.ctaLabel || t('seeAll')}
        </Link>
      }
    >
      <Reveal>
        <Layout products={section.products} lang={lang} text={section.text} />
      </Reveal>
    </Chapter>
  );
}
