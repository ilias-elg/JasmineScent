import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ProductCard } from '../product/ProductCard.jsx';
import { Chapter } from '../ui/Chapter.jsx';
import { Reveal } from '../ui/Reveal.jsx';

/** A text-only tile set among the photographs. */
function Note({ text, className = '' }) {
  if (!text) return null;
  return (
    <div className={`flex flex-col justify-between border-t border-ivory pt-4 ${className}`}>
      <p className="font-display text-xl leading-snug sm:text-2xl">{text}</p>
    </div>
  );
}

const card = (product, lang, props) => (
  <ProductCard key={product.id} product={product} lang={lang} {...props} />
);

const GRID = 'grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4 lg:gap-x-8';

const plain = ({ products, lang, text }) => (
  <>
    <Note text={text} className="mb-10 max-w-xl" />
    <div className={GRID}>{products.map((product) => card(product, lang))}</div>
  </>
);

const layouts = {
  lead: plain,
  stagger: plain,
  split: plain,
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
