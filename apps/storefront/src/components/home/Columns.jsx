import { Chapter } from '../ui/Chapter.jsx';
import { Reveal } from '../ui/Reveal.jsx';

/** Format guide: each size set very large. */
export function DecantGuide({ section, number, tone }) {
  return (
    <Chapter number={number} tone={tone} eyebrow={section.eyebrow} title={section.title}>
      {section.text && <p className="mb-12 max-w-xl text-lg text-smoke">{section.text}</p>}
      <ul className="grid divide-charcoal/30 border-y border-charcoal/30 max-md:divide-y md:grid-cols-3 md:divide-x">
        {(section.data.items ?? []).map((item, i) => (
          <li key={item.size} className="py-10 md:px-8 md:first:ps-0">
            <Reveal delay={i * 0.08}>
              <p className="font-display text-8xl leading-none lg:text-9xl">{item.size}</p>
              <h3 className="mt-6 text-3xl italic">{item.title}</h3>
              <p className="mt-3 text-smoke">{item.text}</p>
            </Reveal>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}

export function WhyUs({ section, number, tone }) {
  return (
    <Chapter number={number} tone={tone} eyebrow={section.eyebrow} title={section.title}>
      <ol className="space-y-10">
        {(section.data.items ?? []).map((item, i) => (
          <li key={item.title} className="grid gap-4 border-t border-charcoal/30 pt-6 lg:grid-cols-12">
            <span aria-hidden="true" className="font-display text-5xl text-gold-ink italic lg:col-span-3">
              {i + 1}.
            </span>
            <h3 className="text-4xl lg:col-span-5">{item.title}</h3>
            <p className="text-smoke lg:col-span-4">{item.text}</p>
          </li>
        ))}
      </ol>
    </Chapter>
  );
}

export function Testimonials({ section, number, tone }) {
  return (
    <Chapter number={number} tone={tone} eyebrow={section.eyebrow} title={section.title}>
      <ul className="space-y-16">
        {section.data.items.map((item, i) => (
          <li key={item.quote} className={i % 2 ? 'lg:ms-auto lg:w-2/3' : 'lg:w-2/3'}>
            <figure>
              <blockquote className="font-display text-4xl leading-tight italic sm:text-5xl">
                <p>&laquo;&nbsp;{item.quote}&nbsp;&raquo;</p>
              </blockquote>
              <figcaption className="label mt-5 text-gold-ink">{item.author}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}
