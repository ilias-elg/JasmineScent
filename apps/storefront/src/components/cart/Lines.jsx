import { formatMAD } from '@jasmina/shared';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { cart } from '../../lib/cart.js';
import { Photo } from '../ui/Photo.jsx';

const STEP = 'inline-flex size-10 items-center justify-center disabled:opacity-30';

function Line({ line, lang }) {
  const { t } = useTranslation();
  return (
    <li className="flex gap-4 border-b border-charcoal/30 py-5">
      <div className="h-28 w-22 shrink-0 bg-beige">
        {line.image && (
          <Photo
            image={line.image}
            alt=""
            widths={[200]}
            className="size-full object-contain mix-blend-multiply"
          />
        )}
      </div>
      <div className="flex min-w-0 grow flex-col">
        {line.brandName && <p className="label text-gold-ink">{line.brandName}</p>}
        <p className="font-display text-xl leading-tight">
          {line.slug ? <Link to={`/${lang}/produits/${line.slug}`}>{line.name}</Link> : t('itemGone')}
        </p>
        <p className="text-sm">{line.variantLabel}</p>
        {line.issue && (
          <p className="text-sm font-semibold text-red-800">
            {t(`issues.${line.issue}`, { count: line.maxQuantity })}
          </p>
        )}
        {/* Named, so a screen reader says which article the buttons change. */}
        <div
          role="group"
          aria-label={line.name ?? t('itemGone')}
          className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2"
        >
          <div className="flex items-center border border-charcoal/40">
            <button
              type="button"
              className={STEP}
              aria-label={t('decrease')}
              disabled={line.quantity <= 1}
              onClick={() => cart.setQuantity(line, line.quantity - 1)}
            >
              <Minus size={16} />
            </button>
            <span aria-live="polite" className="w-8 text-center font-semibold">
              {line.quantity}
            </span>
            <button
              type="button"
              className={STEP}
              aria-label={t('increase')}
              disabled={line.quantity >= (line.maxQuantity ?? 0)}
              onClick={() => cart.setQuantity(line, line.quantity + 1)}
            >
              <Plus size={16} />
            </button>
          </div>
          <p className="font-semibold">{formatMAD(line.unitPriceCents * line.quantity)}</p>
          <button
            type="button"
            className={STEP}
            aria-label={t('removeItem')}
            onClick={() => cart.remove(line)}
          >
            <Trash2 size={18} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </li>
  );
}

export function Lines({ lines, lang }) {
  return (
    <ul>
      {lines.map((line) => (
        <Line key={`${line.productId}:${line.variantId}`} line={line} lang={lang} />
      ))}
    </ul>
  );
}

/** Subtotal, delivery, discount and total, as the server computed them. */
export function Totals({ quote }) {
  const { t } = useTranslation();
  const rows = [
    ['subtotal', formatMAD(quote.subtotalCents)],
    quote.discountCents > 0 && ['discount', `− ${formatMAD(quote.discountCents)}`],
    ['delivery', quote.shippingCents ? formatMAD(quote.shippingCents) : t('free')],
  ].filter(Boolean);
  return (
    <dl>
      {rows.map(([key, value]) => (
        <div key={key} className="flex justify-between py-1">
          <dt>{t(key)}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
      <div className="mt-2 flex items-baseline justify-between border-t border-charcoal pt-3">
        <dt className="label">{t('total')}</dt>
        <dd className="font-display text-3xl">{formatMAD(quote.totalCents)}</dd>
      </div>
    </dl>
  );
}
