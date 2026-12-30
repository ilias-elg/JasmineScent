import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Chapter } from '../ui/Chapter.jsx';
import { Photo } from '../ui/Photo.jsx';

/** A strip that scrolls sideways, one plate per scent family found in the catalog. */
export function Families({ section, lang, number, tone }) {
  const { t } = useTranslation();
  return (
    <Chapter number={number} tone={tone} eyebrow={section.eyebrow || t('scrollHint')} title={section.title}>
      <ul
        // Focusable so the strip can be scrolled with the keyboard.
        tabIndex={0}
        aria-label={section.title}
        className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-6 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:-mx-14 lg:scroll-px-14 lg:gap-8 lg:px-14"
      >
        {section.families.map((family) => (
          <li key={family.key} className={`w-[68vw] shrink-0 snap-start sm:w-80 `}>
            <Link to={`/${lang}/collections?family=${family.key}`} className="group block">
              <div className="fx-plate aspect-[3/4] overflow-hidden">
                {family.image && (
                  <Photo
                    image={family.image}
                    alt=""
                    sizes="(min-width: 640px) 20rem, 68vw"
                    className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                )}
              </div>
              <span className="mt-4 block font-display text-4xl leading-none">
                {t(`families.${family.key}`)}
              </span>
              <span className="label mt-2 block text-gold-ink">
                {t('references', { count: family.count })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}
