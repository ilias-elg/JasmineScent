import { useTranslation } from 'react-i18next';
import { Reveal } from './Reveal.jsx';

const TONES = {
  // Every chapter is see-through, so the sparks behind the shop show on it.
  ivory: 'text-ivory',
  beige: 'text-ivory',
  charcoal: 'text-ivory',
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
        <Reveal className="mt-6 mb-10 lg:mb-14">
          <h2 className="max-w-3xl text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">{title}</h2>
        </Reveal>
        {children}
      </div>
    </section>
  );
}
