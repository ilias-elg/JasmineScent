import { useTranslation } from 'react-i18next';
import { Reveal } from './Reveal.jsx';

const TONES = {
  // Every chapter is see-through, so the sparks behind the shop show on it.
  ivory: 'text-ivory',
  beige: 'bg-blush/5 text-ivory',
  charcoal: 'bg-black/30 text-ivory',
};

/** A magazine chapter: running head, large numeral, then the title. */
export function Chapter({ number, tone = 'ivory', eyebrow, title, action, children }) {
  const { t } = useTranslation();
  const numeral = String(number).padStart(2, '0');
  const dark = tone === 'charcoal';
  const accent = dark ? 'text-champagne' : 'text-gold-ink';
  return (
    <section className={`${TONES[tone]} relative overflow-hidden`}>
      <div className="container-maison relative py-16 lg:py-28">
        <div className="label flex justify-between gap-4 border-t border-ivory/30 pt-3">
          <span>
            {t('chapter')} {numeral}
          </span>
          {eyebrow && <span className={accent}>{eyebrow}</span>}
          {action}
        </div>
        <Reveal className="mt-8 mb-12 grid items-end gap-x-8 lg:mb-20 lg:grid-cols-12">
          <span
            aria-hidden="true"
            className={`font-display text-[7rem] leading-[0.75] italic sm:text-[10rem] lg:col-span-3 ${accent}`}
          >
            {numeral}
          </span>
          <h2 className="mt-6 text-5xl leading-[0.95] sm:text-6xl lg:col-span-9 lg:mt-0 lg:text-8xl">
            {title}
          </h2>
        </Reveal>
        {children}
      </div>
    </section>
  );
}
