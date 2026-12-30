import { formatMAD } from '@jasmina/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { trackGlow } from '../../lib/effects.js';
import { cutoutImage } from '../../lib/cutouts.js';
import { Photo } from '../ui/Photo.jsx';

/** Editorial product card: large photo, brand, serif name, one price line per size. */
export function ProductCard({ product, lang, large = false }) {
  const { t } = useTranslation();
  const cutout = cutoutImage(product);
  const image = cutout ?? product.image;
  const hoverImage = cutout ? null : product.hoverImage;
  const sizes = large ? '(min-width: 1024px) 45vw, 100vw' : '(min-width: 1024px) 22vw, 50vw';
  const photo = `absolute inset-0 size-full transition-opacity duration-500 ${cutout ? 'object-contain p-3' : 'object-cover'}`;
  return (
    <article className="fx-card group relative flex h-full flex-col" onPointerMove={trackGlow}>
      <div
        className={`${cutout ? 'fx-plate-clear' : 'fx-plate'} relative mb-3 ${large ? 'aspect-[4/5] lg:aspect-auto lg:grow' : 'aspect-[4/5]'}`}
      >
        {image && (
          <Photo
            image={image}
            sizes={sizes}
            className={`${photo} ${hoverImage ? 'group-hover:opacity-0' : ''} ${product.inStock ? '' : 'opacity-60'}`}
          />
        )}
        {hoverImage && (
          <Photo
            image={hoverImage}
            sizes={sizes}
            alt=""
            className={`${photo} opacity-0 group-hover:opacity-100`}
          />
        )}
        {(!product.inStock || product.onSale) && (
          <p className="label absolute start-0 top-0 bg-blush px-3 py-1.5 text-charcoal">
            {t(product.inStock ? 'onSale' : 'soldOut')}
          </p>
        )}
      </div>
      <div className="border-t border-ivory/30 pt-3">
        {product.brand && <p className="label text-gold-ink">{product.brand.name}</p>}
        <h3 className={`mt-1 leading-tight ${large ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl'}`}>
          {/* The link's overlay makes the whole card clickable. */}
          <Link to={`/${lang}/produits/${product.slug}`} className="after:absolute after:inset-0">
            {product.name}
          </Link>
        </h3>
        <dl className="mt-2 text-sm text-smoke">
          {product.variants.map((variant) => (
            <div
              key={variant.id}
              className={`flex items-baseline gap-2 ${variant.inStock ? '' : 'line-through'}`}
            >
              <dt className="font-medium whitespace-nowrap">{variant.label}</dt>
              <span aria-hidden="true" className="grow border-b border-dotted border-ivory/30" />
              <dd className="font-semibold whitespace-nowrap">
                {formatMAD(variant.priceCents)}
                {!variant.inStock && <span className="sr-only"> ({t('soldOut')})</span>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
