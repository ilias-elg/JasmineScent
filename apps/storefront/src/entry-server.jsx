import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouterProvider, createStaticHandler, createStaticRouter } from 'react-router';
import { App } from './App.jsx';
import { directionOf, localeFromPath } from './i18n/index.js';
import { CRAWLER_FILES, crawlerFile } from './lib/crawlers.js';
import { renderHead } from './lib/head.js';
import { routes } from './routes/index.jsx';

const handler = createStaticHandler(routes);

export async function render(url, { origin }) {
  const { pathname, search } = new URL(url, origin);
  if (CRAWLER_FILES[pathname]) return { file: await crawlerFile(pathname, origin) };
  if (pathname === '/') return { redirect: `/fr${search}`, status: 302 };

  const context = await handler.query(new Request(new URL(pathname + search, origin)));
  if (context instanceof Response) {
    return { redirect: context.headers.get('Location'), status: context.status };
  }

  const lang = localeFromPath(pathname);
  const router = createStaticRouter(handler.dataRoutes, context);
  // The router state is written separately so it sits outside the element React hydrates.
  const html = renderToString(
    <StrictMode>
      <App lang={lang}>
        <StaticRouterProvider router={router} context={context} hydrate={false} />
      </App>
    </StrictMode>,
  );

  return {
    status: context.statusCode,
    lang,
    dir: directionOf(lang),
    head: renderHead(context.matches, context.loaderData, { origin, pathname, status: context.statusCode }),
    html,
    dataScript: `<script>window.__DATA__=${serialize(context)}</script>`,
  };
}

// `<` is escaped so data can never close the script tag.
function serialize({ loaderData, errors }) {
  const safeErrors = errors
    ? Object.fromEntries(Object.entries(errors).map(([id, e]) => [id, { status: e.status ?? 500 }]))
    : null;
  return JSON.stringify({ loaderData, errors: safeErrors }).replace(/</g, '\\u003c');
}
