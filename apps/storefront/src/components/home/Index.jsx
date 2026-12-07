import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Chapter } from '../ui/Chapter.jsx';
import { Photo } from '../ui/Photo.jsx';

const numeral = (i) => String(i + 1).padStart(2, '0');

/** Collections listed like a table of contents. */
export function Collections({ section, lang, number, tone }) {
  const { t } = useTranslation();
  return (
    <Chapter number={number} tone={tone} eyebrow={section.eyebrow} title={section.title}>
      <ol className="border-b border-charcoal/30">
        {section.collections.map((collection, i) => (
          <li key={collection.slug} className="border-t border-charcoal/30">
            <Link
              to={`/${lang}/collections/${collection.slug}`}
              className="group flex items-center gap-4 py-4 sm:gap-8"
            >
              <span aria-hidden="true" className="label w-8 shrink-0 text-gold-ink">
                {numeral(i)}
              </span>
              <span className="grow font-display text-3xl leading-tight group-hover:italic sm:text-5xl">
                {collection.name}
              </span>
              <span className="label whitespace-nowrap text-smoke max-sm:hidden">
                {t('references', { count: collection.count })}
              </span>
              {collection.image && (
                <Photo
                  image={collection.image}
                  alt=""
                  widths={[160, 320]}
                  sizes="6rem"
                  className="h-20 w-16 shrink-0 object-cover sm:h-28 sm:w-24"
                />
              )}
            </Link>
          </li>
        ))}
      </ol>
    </Chapter>
  );
}

/** Indexed accordion. Native <details>, so it works before JavaScript arrives. */
export function Faq({ section, number, tone }) {
  return (
    <Chapter number={number} tone={tone} eyebrow={section.eyebrow} title={section.title}>
      <div className="border-b border-charcoal/30 lg:ms-[25%]">
        {section.data.items.map((item, i) => (
          <details key={item.question} className="group border-t border-charcoal/30">
            <summary className="flex cursor-pointer list-none items-center gap-5 py-6 [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true" className="label w-8 shrink-0 text-gold-ink">
                {numeral(i)}
              </span>
              <h3 className="grow text-2xl sm:text-3xl">{item.question}</h3>
              <Plus
                size={20}
                strokeWidth={1}
                className="shrink-0 transition-transform group-open:rotate-45"
              />
            </summary>
            <p className="ps-13 pb-6 text-smoke">{item.answer}</p>
          </details>
        ))}
      </div>
    </Chapter>
  );
}
