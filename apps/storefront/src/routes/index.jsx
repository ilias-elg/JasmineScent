import { RootLayout } from '../components/layout/RootLayout.jsx';
import { ACTIVE_LOCALES, localeFromPath } from '../i18n/index.js';
import { load } from '../lib/api.js';
import { Account } from './Account.jsx';
import { Cart } from './Cart.jsx';
import { Checkout } from './Checkout.jsx';
import { Confirmation } from './Confirmation.jsx';
import { ErrorPage, PageError } from './ErrorPage.jsx';
import { Home, homeLoader, homeMeta } from './Home.jsx';
import { Listing, listingLoader, listingMeta } from './Listing.jsx';
import { Product, productLoader, productMeta } from './Product.jsx';

async function rootLoader({ request }) {
  const lang = localeFromPath(new URL(request.url).pathname);
  return { settings: await load('/settings', { request, params: { lang } }) };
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
  handle: { meta: () => ({ title, noindex: true }) },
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
  personal(lang, 'compte', Account, 'Mon compte'),
  personal(lang, 'panier', Cart, 'Panier'),
  personal(lang, 'commande', Checkout, 'Commande'),
  personal(lang, 'commande/confirmation', Confirmation, 'Confirmation'),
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
