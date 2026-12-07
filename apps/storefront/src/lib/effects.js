// Pointer effects. Mouse only, and never for people who ask for reduced motion.
import Lenis from 'lenis';
import { useEffect } from 'react';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = (event) => event.pointerType === 'mouse' && !calm();

/** The element leans towards the pointer. */
export const magnetic = {
  onPointerMove(event) {
    if (!mouse(event)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left - box.width / 2) * 0.18;
    const y = (event.clientY - box.top - box.height / 2) * 0.35;
    event.currentTarget.style.translate = `${x}px ${y}px`;
  },
  onPointerLeave(event) {
    event.currentTarget.style.translate = '';
  },
};

/** Tells the stylesheet where the pointer is, for the glow that follows it. */
export function trackGlow(event) {
  if (!mouse(event)) return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`);
}

/** Eased wheel scrolling. Menus and drawers keep their own scrolling. */
export function useSmoothScroll() {
  useEffect(() => {
    if (calm()) return undefined;
    const lenis = new Lenis({
      autoRaf: true,
      duration: 1.1,
      prevent: (node) => node.tagName === 'DIALOG',
    });
    return () => lenis.destroy();
  }, []);
}
