import { redirect } from 'react-router';
import { RootLayout } from '../components/layout/RootLayout.jsx';
import { ACTIVE_LOCALES, localeFromPath } from '../i18n/index.js';
import { load } from '../lib/api.js';
import { Account } from './Account.jsx';
import { Cart } from './Cart.jsx';
import { Checkout } from './Checkout.jsx';
import { Confirmation } from './Confirmation.jsx';
import { ErrorPage, PageError } from './ErrorPage.jsx';
import { Home, homeLoader, homeMeta } from './Home.jsx';
import { ContentPage, pageLoader, pageMeta } from './Page.jsx';
import { Listing, listingLoader, listingMeta } from './Listing.jsx';
import { Product, productLoader, productMeta } from './Product.jsx';

async function rootLoader({ request }) {
  const { pathname, search } = new URL(request.url);
  const lang = localeFromPath(pathname);
  const settings = await load('/settings', { request, params: { lang } });
  // A language the owner has not opened sends the visitor to French.
  if (!settings.languages.includes(lang)) throw redirect(`${pathname.replace(`/${lang}`, '/fr')}${search}`);
  return { settings };
}

// A missing page must be a real 404, so the catch-all route throws from its loader.
const notFoundLoader = () => {
  throw new Response(null, { status: 404 });
};

const listing = (lang, kind, path) => ({
  path,
  id: `${kind}-${lang}`,
  loader: listingLoader(kind),
  Component: Listing,
  handle: { meta: listingMeta },
});

/** A shopper's own pages: never indexed. */
const personal = (lang, path, Component, title) => ({
  path,
  id: `${path}-${lang}`,
  Component,
  handle: { meta: (_data, { t }) => ({ title: t(title), noindex: true }) },
});

/** Pages under one language prefix. */
const pages = (lang) => [
  { index: true, id: `home-${lang}`, loader: homeLoader, Component: Home, handle: { meta: homeMeta } },
  listing(lang, 'all', 'collections'),
  listing(lang, 'collection', 'collections/:slug'),
  listing(lang, 'brand', 'marques/:slug'),
  listing(lang, 'search', 'recherche'),
  {
    path: 'produits/:slug',
    id: `product-${lang}`,
    loader: productLoader,
    Component: Product,
    handle: { meta: productMeta },
  },
  {
    path: 'pages/:slug',
    id: `page-${lang}`,
    loader: pageLoader,
    Component: ContentPage,
    handle: { meta: pageMeta },
  },
  personal(lang, 'compte', Account, 'account'),
  personal(lang, 'panier', Cart, 'cart'),
  personal(lang, 'commande', Checkout, 'checkout'),
  personal(lang, 'commande/confirmation', Confirmation, 'orderNumber'),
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
