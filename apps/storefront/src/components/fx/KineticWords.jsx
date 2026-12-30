import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';

function Line({ word, progress, direction }) {
  const x = useTransform(progress, [0, 1], [0, direction * 140]);
  const opacity = useTransform(progress, [0, 1], [0.09, 0.24]);
  return (
    <m.span style={{ x, opacity }} className="block whitespace-nowrap">
      {word}
    </m.span>
  );
}

/** Huge faint words that slide apart as the page scrolls. Decoration only. */
export function KineticWords({ words, className = '' }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 flex flex-col justify-center overflow-hidden text-center font-display text-[16vw] leading-[0.95] tracking-[0.06em] text-blush uppercase ${className || "lg:text-[11vw]"}`}
    >
      {words.map((word, i) =>
        reduced ? (
          <span key={word} className="block whitespace-nowrap opacity-10">
            {word}
          </span>
        ) : (
          <Line key={word} word={word} progress={scrollYProgress} direction={i % 2 ? 1 : -1} />
        ),
      )}
    </div>
  );
}
