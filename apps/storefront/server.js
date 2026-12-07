// Server rendering for local development (`npm run dev`) and production (`npm run build && npm start`).
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import compression from 'compression';
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { renderPage } from './render.js';

const root = path.dirname(fileURLToPath(import.meta.url));

export async function createServer({ prod = false } = {}) {
  const app = express();
  app.disable('x-powered-by');
  const backend = process.env.BACKEND_URL || 'http://localhost:4000';
  // In production on Vercel this is a rewrite; the browser always calls /api on the same origin.
  app.use(createProxyMiddleware({ target: backend, pathFilter: '/api', xfwd: true }));

  let vite;
  let template;
  let render;
  if (prod) {
    app.use(compression());
    const client = path.join(root, 'dist/client');
    app.use('/assets', express.static(path.join(client, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use(express.static(client, { index: false }));
    template = await readFile(path.join(client, 'index.html'), 'utf8');
    ({ render } = await import(pathToFileURL(path.join(root, 'dist/server/entry-server.js')).href));
  } else {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({ root, server: { middlewareMode: true }, appType: 'custom' });
    app.use(vite.middlewares);
  }

  app.use(async (req, res, next) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') return res.sendStatus(405);
      let page = template;
      let renderer = render;
      if (vite) {
        const source = await readFile(path.join(root, 'index.html'), 'utf8');
        page = await vite.transformIndexHtml(req.originalUrl, source);
        ({ render: renderer } = await vite.ssrLoadModule('/src/entry-server.jsx'));
      }
      const origin = process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`;
      const result = await renderPage({ template: page, render: renderer, url: req.originalUrl, origin });
      res.status(result.status).set(result.headers).send(result.body);
    } catch (error) {
      vite?.ssrFixStacktrace(error);
      next(error);
    }
  });
  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const envFile = path.resolve(root, '../../.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const prod = process.argv.includes('--prod');
  const port = Number(process.env.STOREFRONT_PORT) || 5173;
  (await createServer({ prod })).listen(port, (error) => {
    if (error) throw error;
    console.log(`Storefront on http://localhost:${port}`);
  });
}
