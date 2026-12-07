// A cloud of glowing rosé particles on a 2D canvas. The server sends an empty canvas; drawing starts in
// the browser, stops when it scrolls away, and does not move for people who ask for reduced motion.
import { useEffect, useRef } from 'react';

// Small ones are nearly white and hot, large ones a deep rose.
const TONES = [
  ['255,248,240', '244,214,190'],
  ['255,226,226', '244,194,194'],
  ['244,194,194', '232,160,180'],
  ['232,160,180', '183,110,121'],
  ['183,110,121', '122,58,78'],
];

// Behind the light pages: deeper pinks, which show on ivory and beige.
const PAGE_TONES = [
  ['255,236,232', '232,160,180'],
  ['244,194,194', '214,130,150'],
  ['232,160,180', '183,110,121'],
  ['214,130,150', '183,110,121'],
  ['183,110,121', '150,80,98'],
];

function sprite([core, edge]) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  const glow = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, `rgba(${core},1)`);
  glow.addColorStop(0.18, `rgba(${core},0.9)`);
  glow.addColorStop(0.45, `rgba(${edge},0.45)`);
  glow.addColorStop(1, `rgba(${edge},0)`);
  context.fillStyle = glow;
  context.fillRect(0, 0, 64, 64);
  return canvas;
}

const between = (min, max) => min + Math.random() * (max - min);

/**
 * `drift`: a slowly turning sphere seen from inside. `rise`: sparks floating upwards.
 * `page`: one fixed canvas behind the whole shop, sparse and soft so that text stays easy to read.
 */
export function ParticleField({ variant = 'drift', page = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas.getContext('2d');
    if (!context) return undefined;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 768;
    const sprites = (page ? PAGE_TONES : TONES).map(sprite);
    const [onSmall, onLarge] = variant === 'rise' ? [35, 80] : page ? [110, 320] : [260, 700];
    const count = small ? onSmall : onLarge;
    const rising = () => ({ x: Math.random(), y: Math.random(), speed: between(0.0006, 0.002) });
    const orbiting = () => {
      const radius = between(0.35, 1.25);
      const around = between(0, Math.PI * 2);
      const tilt = Math.acos(between(-1, 1));
      return {
        x: radius * Math.sin(tilt) * Math.cos(around),
        y: radius * Math.sin(tilt) * Math.sin(around),
        z: radius * Math.cos(tilt),
      };
    };
    const particles = Array.from({ length: count }, () => {
      const size = Math.random();
      return {
        ...(variant === 'rise' ? rising() : orbiting()),
        size: between(0.5, 1) + size ** 3 * 2.2,
        tone: Math.floor(size * TONES.length),
        phase: between(0, Math.PI * 2),
      };
    });

    // A few large, soft orbs floating in front.
    const orbs = Array.from({ length: small ? 3 : 7 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: between(50, 130),
      phase: between(0, Math.PI * 2),
    }));

    let width = 0;
    let height = 0;
    let frame = 0;
    let time = 0;
    let visible = false;
    const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };

    const paint = (tone, x, y, size, alpha) => {
      context.globalAlpha = alpha;
      context.drawImage(sprites[tone], x - size / 2, y - size / 2, size, size);
    };

    function draw() {
      context.clearRect(0, 0, width, height);
      // Adding light would vanish on ivory, so the page backdrop paints normally.
      context.globalCompositeOperation = page ? 'source-over' : 'lighter';
      pointer.easedX += (pointer.x - pointer.easedX) * 0.06;
      pointer.easedY += (pointer.y - pointer.easedY) * 0.06;

      if (variant === 'rise') {
        for (const p of particles) {
          p.y -= p.speed;
          if (p.y < -0.05) Object.assign(p, rising(), { y: 1.05 });
          const sway = Math.sin(time * 6 + p.phase) * 14;
          paint(p.tone, p.x * width + sway, p.y * height, p.size * 11, 0.25 + 0.55 * Math.min(1, p.y));
        }
        return;
      }

      for (const orb of orbs) {
        // A bright heart inside a wide halo, like a close spark.
        paint(
          2,
          orb.x * width + Math.sin(time * 1.4 + orb.phase) * 60 + pointer.easedX * orb.size * 0.3,
          orb.y * height + Math.cos(time + orb.phase) * 45 + pointer.easedY * orb.size * 0.3,
          orb.size,
          page ? 0.4 : 0.75,
        );
      }

      const turn = time * 0.08 + pointer.easedX * 0.25;
      const lean = time * 0.04 + pointer.easedY * 0.12;
      const breathe = 1 + Math.sin(time * 0.6) * 0.025;
      const scale = Math.max(width, height) * 0.5 * breathe;
      const [sinY, cosY] = [Math.sin(turn), Math.cos(turn)];
      const [sinX, cosX] = [Math.sin(lean), Math.cos(lean)];
      for (const p of particles) {
        const x = p.x * cosY + p.z * sinY;
        const depthAfterTurn = p.z * cosY - p.x * sinY;
        const y = p.y * cosX - depthAfterTurn * sinX;
        const z = depthAfterTurn * cosX + p.y * sinX;
        // Perspective: closer particles are larger, the few very close ones become soft orbs.
        const near = 1.5 - z;
        if (near < 0.2) continue;
        const zoom = 1 / near;
        const size = Math.min(70, p.size * 12 * zoom);
        paint(
          p.tone,
          width / 2 + x * scale * zoom,
          height / 2 + y * scale * zoom,
          size,
          size > 30 ? 0.35 : 0.85,
        );
      }
    }

    function loop() {
      time += 0.004;
      draw();
      frame = requestAnimationFrame(loop);
    }
    const run = () => {
      cancelAnimationFrame(frame);
      if (still) draw();
      else if (visible) loop();
    };

    const resize = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      run();
    });
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    const move = (event) => {
      pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
    };
    resize.observe(canvas);
    watch.observe(canvas);
    if (!still) window.addEventListener('pointermove', move, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      window.removeEventListener('pointermove', move);
    };
  }, [variant, page]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none inset-0 size-full ${page ? 'fixed -z-10 opacity-70' : 'absolute'}`}
    />
  );
}

/** The glow and sparks of the dark spreads, which are opaque and so carry their own. */
export function NightSky({ variant }) {
  return (
    <div aria-hidden="true" className="fx-night pointer-events-none absolute inset-0 overflow-hidden">
      <ParticleField variant={variant} />
    </div>
  );
}

/** The backdrop of every page: a soft rose glow and drifting sparks. */
export function PageSky() {
  return (
    <>
      <div aria-hidden="true" className="fx-page-glow pointer-events-none fixed inset-0 -z-10" />
      <ParticleField page />
    </>
  );
}
