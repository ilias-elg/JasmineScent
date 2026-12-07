import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { Button } from '../ui/Button.jsx';
import { Photo } from '../ui/Photo.jsx';

/** The cover: an oversized headline running over a tall photograph that drifts as you scroll. */
export function Hero({ section, storeName }) {
  const frame = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '8%']);
  const { image, data } = section;

  return (
    <section className="overflow-hidden bg-ivory">
      <div className="container-maison">
        <p className="label flex justify-between gap-4 border-b border-charcoal/30 py-3">
          <span>{section.eyebrow}</span>
          <span>{data.season}</span>
          <span className="max-sm:hidden">{storeName}</span>
        </p>
        <div className="grid pb-14 lg:grid-cols-12 lg:pb-20">
          <h1 className="relative z-10 pt-10 text-[17vw] leading-[0.86] tracking-tight sm:text-[14vw] lg:col-start-1 lg:col-end-9 lg:row-start-1 lg:self-center lg:pt-0 lg:text-[min(10.5vw,10.5rem)]">
            {section.title}
          </h1>
          {image && (
            <figure className="relative -mt-[3vw] ms-10 flex gap-3 lg:col-start-6 lg:col-end-13 lg:row-start-1 lg:ms-0 lg:mt-8">
              <div
                ref={frame}
                className="relative aspect-[3/4] w-full overflow-hidden lg:aspect-auto lg:h-[clamp(32rem,calc(100dvh-15rem),48rem)]"
              >
                <m.div className="absolute inset-x-0 -top-[8%] bottom-0" style={reduced ? undefined : { y }}>
                  <Photo
                    image={image}
                    eager
                    widths={[640, 960, 1400]}
                    sizes="(min-width: 1024px) 55vw, 90vw"
                    className="size-full object-cover"
                  />
                </m.div>
                {/* Keeps the headline readable where it crosses the photograph. */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-linear-to-r from-ivory/85 via-ivory/20 via-30% to-transparent to-55% max-lg:hidden"
                />
              </div>
              {data.caption && (
                <figcaption className="label self-end text-smoke [writing-mode:vertical-rl] rotate-180">
                  {data.caption}
                </figcaption>
              )}
            </figure>
          )}
          <div className="mt-10 flex flex-col items-start gap-6 lg:col-start-1 lg:col-end-5 lg:row-start-2 lg:-mt-32">
            {section.text && <p className="max-w-sm text-lg text-smoke">{section.text}</p>}
            {section.ctaLabel && section.ctaHref && <Button to={section.ctaHref}>{section.ctaLabel}</Button>}
          </div>
        </div>
      </div>
    </section>
  );
}
