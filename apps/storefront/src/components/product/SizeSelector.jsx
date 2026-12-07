import { formatMAD } from '@jasmina/shared';
import { useTranslation } from 'react-i18next';

/** A little vial whose height follows the size, so formats compare at a glance. */
function Vial({ ratio }) {
  const height = 20 + Math.round(ratio * 24);
  return (
    <svg width="18" height="56" viewBox="0 0 18 56" aria-hidden="true" fill="none" stroke="currentColor">
      <rect x="5.5" y={56 - height - 9.5} width="7" height="7" />
      <rect x="2.5" y={55.5 - height} width="13" height={height} rx="2" />
      <rect
        x="3"
        y={55 - height * 0.62}
        width="12"
        height={height * 0.62 - 0.5}
        className="fill-champagne"
        stroke="none"
      />
    </svg>
  );
}

export function SizeSelector({ variants, selected, onSelect }) {
  const { t } = useTranslation();
  const largest = Math.max(...variants.map((v) => v.sizeMl ?? 0), 1);
  return (
    <fieldset>
      <legend className="label mb-3 text-gold-ink">{t('chooseSize')}</legend>
      <div className="grid grid-cols-3 gap-3">
        {variants.map((variant) => (
          <label
            key={variant.id}
            className={`relative flex cursor-pointer flex-col items-center gap-2 border px-2 py-4 text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-gold-ink ${variant.id === selected ? 'border-charcoal bg-beige' : 'border-charcoal/25'} ${variant.inStock ? '' : 'cursor-not-allowed line-through opacity-75'}`}
          >
            <input
              type="radio"
              name="variant"
              value={variant.id}
              checked={variant.id === selected}
              disabled={!variant.inStock}
              onChange={() => onSelect(variant.id)}
              className="sr-only"
            />
            {variant.sizeMl && <Vial ratio={variant.sizeMl / largest} />}
            <span className="font-display text-2xl leading-none">{variant.label}</span>
            <span className="text-sm font-semibold">{formatMAD(variant.priceCents)}</span>
            {variant.sizeMl && variant.inStock && (
              <span className="text-xs text-smoke">
                {t('perMl', { price: formatMAD(variant.pricePerMlCents) })}
              </span>
            )}
            {!variant.inStock && <span className="text-xs">{t('soldOut')}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
