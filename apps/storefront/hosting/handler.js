// The Vercel function: renders pages on the server.
// Without BACKEND_URL it is a preview: it answers from preview-data.json and asks not to be indexed.
import { readFileSync } from 'node:fs';
import { renderPage } from '../render.js';
import { render } from '../src/entry-server.jsx';
import data from './preview-data.json';
import { createPreviewApi } from './previewApi.js';

const preview = !process.env.BACKEND_URL;

const { answer, quote } = preview ? createPreviewApi(data) : {};

if (preview) {
  globalThis.__API_ADAPTER__ = async (config) => {
    const body = answer(config.url, config.params);
    if (body) return { data: body, status: 200, statusText: 'OK', headers: {}, config };
    throw Object.assign(new Error('Not in the preview data'), { response: { status: 404 } });
  };
}

const template = readFileSync(new URL('./template.html', import.meta.url), 'utf8');

/** Vercel may already have parsed the body; a plain server has not. */
async function readJson(req) {
  if (req.body) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 20_000) throw new Error('Too large');
  }
  return JSON.parse(text);
}

export default async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] ?? req.headers.host;
  const origin = process.env.FRONTEND_URL || `${req.headers['x-forwarded-proto'] ?? 'https'}://${host}`;
  const url = new URL(req.url, origin);
  // The hosting route passes the visited path along as a parameter.
  const visited = url.searchParams.get('__path');
  if (visited !== null) {
    url.searchParams.delete('__path');
    url.pathname = visited.replace(/^\/+/, '/') || '/';
  }
  if (preview) res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (preview && url.pathname.startsWith('/api/') && req.method !== 'GET') {
    const send = (status, body) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(body));
    };
    if (url.pathname !== '/api/cart/quote') {
      // Nothing can be saved without a database.
      send(503, { error: { code: 'preview', message: 'Aperçu sans base de données' } });
      return;
    }
    try {
      send(200, quote(await readJson(req)));
    } catch {
      send(400, { error: { code: 'bad_request' } });
    }
    return;
  }

  if (preview && url.pathname.startsWith('/api/')) {
    const body = answer(url.pathname.slice('/api'.length), Object.fromEntries(url.searchParams));
    res.statusCode = body ? 200 : 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(body ?? { error: { code: 'not_in_preview' } }));
    return;
  }

  try {
    const page = await renderPage({ template, render, url: url.pathname + url.search, origin });
    res.writeHead(page.status, page.headers);
    res.end(page.body);
  } catch (error) {
    console.error(error);
    res.statusCode = 500;
    res.end('Erreur');
  }
}
