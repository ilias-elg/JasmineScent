import { useTranslation } from 'react-i18next';
import { Photo } from '../ui/Photo.jsx';

/** Swiped sideways on a phone, stacked like magazine plates on a wide screen. */
export function Gallery({ images, name }) {
  const { t } = useTranslation();
  if (!images.length) return <div className="fx-plate aspect-[4/5]" />;
  return (
    <ul
      tabIndex={0}
      aria-label={t('photosOf', { name })}
      className="-mx-5 flex snap-x snap-mandatory overflow-x-auto sm:-mx-8 lg:mx-0 lg:flex-col lg:gap-6 lg:overflow-visible"
    >
      {images.map((image, i) => (
        <li
          key={image.url}
          className={`fx-plate shrink-0 snap-center lg:w-full ${images.length > 1 ? 'w-[88%]' : 'w-full'}`}
        >
          <Photo
            image={image}
            eager={i === 0}
            widths={[640, 960, 1400]}
            sizes="(min-width: 1024px) 55vw, 90vw"
            className="aspect-[4/5] w-full object-contain mix-blend-multiply"
          />
        </li>
      ))}
    </ul>
  );
}
