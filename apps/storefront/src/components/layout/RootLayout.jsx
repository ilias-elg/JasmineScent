import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, ScrollRestoration, useLoaderData, useLocation, useMatches } from 'react-router';
import { localeFromPath } from '../../i18n/index.js';
import { useSmoothScroll } from '../../lib/effects.js';
import { applyHead, buildHead } from '../../lib/head.js';
import { CartDrawer } from '../cart/CartDrawer.jsx';
import { PageSky } from '../fx/ParticleField.jsx';
import { Announcement } from './Announcement.jsx';
import { Footer } from './Footer.jsx';
import { Header } from './Header.jsx';

/** Keeps <head> in step with client-side navigation. The server wrote it for the first page. */
function HeadSync() {
  const matches = useMatches();
  const { pathname } = useLocation();
  const serverRendered = useRef(pathname);

  useEffect(() => {
    if (serverRendered.current === pathname) return;
    serverRendered.current = null;
    const loaderData = Object.fromEntries(matches.map((m) => [m.id, m.loaderData]));
    const status = matches.some((m) => m.id === 'not-found') ? 404 : 200;
    applyHead(buildHead(matches, loaderData, { origin: window.location.origin, pathname, status }));
  }, [matches, pathname]);
  return null;
}

function Shell({ settings, children }) {
  const { t } = useTranslation();
  const lang = localeFromPath(useLocation().pathname);
  useSmoothScroll();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenu"
        className="label sr-only z-50 bg-charcoal px-4 py-3 text-ivory focus:not-sr-only focus:absolute"
      >
        {t('skipToContent')}
      </a>
      <Announcement messages={settings.announcements} />
      <Header settings={settings} lang={lang} />
      <main id="contenu" className="grow">
        {children}
      </main>
      <Footer settings={settings} lang={lang} />
      <CartDrawer lang={lang} />
      <PageSky />
    </div>
  );
}

export function RootLayout() {
  const { settings } = useLoaderData();
  return (
    <Shell settings={settings}>
      <Outlet />
      <HeadSync />
      <ScrollRestoration />
    </Shell>
  );
}
