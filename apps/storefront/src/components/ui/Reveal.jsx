import { m, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

/**
 * Fades a block up as it scrolls into view. The server renders it visible, so content never depends on
 * JavaScript; only blocks still below the screen when the page loads are animated.
 */
export function Reveal({ children, delay = 0, className }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const [armed, setArmed] = useState(false);
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });

  useEffect(() => {
    if (!reduced && ref.current.getBoundingClientRect().top > window.innerHeight) setArmed(true);
  }, [reduced]);

  const hidden = armed && !inView;
  return (
    <m.div
      ref={ref}
      className={className}
      initial={false}
      animate={hidden ? { opacity: 0, y: 18 } : { opacity: 1, y: 0 }}
      transition={hidden ? { duration: 0 } : { duration: 0.7, delay, ease: [0.22, 0.61, 0.36, 1] }}
    >
      {children}
    </m.div>
  );
}
