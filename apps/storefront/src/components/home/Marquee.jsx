import { Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

/** The houses carried, drifting past. Moving content can be paused. */
export function Marquee({ section, lang }) {
  const { t } = useTranslation();
  const [paused, setPaused] = useState(false);
  const row = (copy) => (
    <ul className="flex shrink-0 items-center" aria-hidden={copy || undefined}>
      {section.brands.map((brand) => (
        <li key={brand.slug} className="px-7 font-display text-3xl whitespace-nowrap italic sm:text-4xl">
          <Link
            to={`/${lang}/marques/${brand.slug}`}
            tabIndex={copy ? -1 : undefined}
            className="hover:underline"
          >
            {brand.name}
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label={t('houses')} className="flex items-center border-y border-charcoal/30">
      <div className="grow overflow-hidden py-5">
        <div className={`marquee flex w-max ${paused ? 'marquee-paused' : ''}`}>
          {row(false)}
          {row(true)}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        aria-label={t(paused ? 'playMarquee' : 'pauseMarquee')}
        className="inline-flex size-12 shrink-0 items-center justify-center border-s border-charcoal/30 motion-reduce:hidden"
      >
        {paused ? <Play size={16} strokeWidth={1.25} /> : <Pause size={16} strokeWidth={1.25} />}
      </button>
    </section>
  );
}
