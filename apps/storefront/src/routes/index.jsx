import { RootLayout } from '../components/layout/RootLayout.jsx';
import { ACTIVE_LOCALES, localeFromPath } from '../i18n/index.js';
import { load } from '../lib/api.js';
import { ErrorPage, PageError } from './ErrorPage.jsx';
import { Home, homeLoader, homeMeta } from './Home.jsx';

async function rootLoader({ request }) {
  const lang = localeFromPath(new URL(request.url).pathname);
  return { settings: await load('/settings', { request, params: { lang } }) };
}

// A missing page must be a real 404, so the catch-all route throws from its loader.
const notFoundLoader = () => {
  throw new Response(null, { status: 404 });
};

/** Pages under one language prefix. */
const pages = (lang) => [
  { index: true, id: `home-${lang}`, loader: homeLoader, Component: Home, handle: { meta: homeMeta } },
];

export const routes = [
  {
    id: 'root',
    path: '/',
    loader: rootLoader,
    // Settings rarely change: do not refetch them on every navigation.
    shouldRevalidate: () => false,
    Component: RootLayout,
    ErrorBoundary: ErrorPage,
    HydrateFallback: () => null,
    children: [
      // The boundary sits below the layout, so an error keeps the header and footer.
      {
        ErrorBoundary: PageError,
        children: [
          ...ACTIVE_LOCALES.map((lang) => ({ path: lang, children: pages(lang) })),
          { path: '*', id: 'not-found', loader: notFoundLoader, Component: () => null },
        ],
      },
    ],
  },
];
