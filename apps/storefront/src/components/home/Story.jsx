import { NightSky } from '../fx/ParticleField.jsx';
import { Button } from '../ui/Button.jsx';
import { Chapter } from '../ui/Chapter.jsx';
import { Photo } from '../ui/Photo.jsx';
import { Reveal } from '../ui/Reveal.jsx';

/** The house in its own words, as a pull-quote spread on the dark pages. */
export function Story({ section, number }) {
  const { image } = section;
  return (
    <Chapter
      number={number}
      tone="charcoal"
      eyebrow={section.eyebrow}
      title={section.title}
      backdrop={<NightSky />}
    >
      <div className="grid items-center gap-12 lg:grid-cols-12">
        <Reveal className={image ? 'lg:col-span-7' : 'lg:col-span-10 lg:col-start-3'}>
          <figure>
            <span aria-hidden="true" className="mb-2 block font-display text-9xl leading-[0.8] text-gold">
              &laquo;
            </span>
            <blockquote className="font-display text-4xl leading-tight italic sm:text-5xl lg:text-6xl">
              <p>{section.text}</p>
            </blockquote>
          </figure>
          {section.ctaLabel && section.ctaHref && (
            <Button to={section.ctaHref} variant="light" className="mt-10">
              {section.ctaLabel}
            </Button>
          )}
        </Reveal>
        {image && (
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9">
            <Photo
              image={image}
              sizes="(min-width: 1024px) 30vw, 90vw"
              className="aspect-[3/5] w-full object-cover"
            />
          </Reveal>
        )}
      </div>
    </Chapter>
  );
}
