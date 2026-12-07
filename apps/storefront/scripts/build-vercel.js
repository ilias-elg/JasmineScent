// Writes Vercel's Build Output API layout: static files plus one server-rendering function.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const output = path.join(root, '.vercel', 'output');
const fn = path.join(output, 'functions', 'ssr.func');
const backend = process.env.BACKEND_URL?.replace(/\/$/, '');

await rm(output, { recursive: true, force: true });
await mkdir(fn, { recursive: true });
await build({ root, build: { outDir: 'dist/client' } });
await build({
  root,
  // Everything is bundled, so the function needs no node_modules.
  ssr: { noExternal: true },
  define: { 'process.env.NODE_ENV': '"production"' },
  build: { ssr: 'hosting/handler.js', outDir: fn, emptyOutDir: false },
});

await cp(path.join(root, 'dist/client'), path.join(output, 'static'), {
  recursive: true,
  filter: (file) => path.basename(file) !== 'index.html',
});
await cp(path.join(root, 'dist/client/index.html'), path.join(fn, 'template.html'));

const json = (file, value) => writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
await json(path.join(fn, 'package.json'), { type: 'module' });
await json(path.join(fn, '.vc-config.json'), {
  runtime: 'nodejs24.x',
  handler: 'handler.js',
  launcherType: 'Nodejs',
});
await json(path.join(output, 'config.json'), {
  version: 3,
  routes: [
    {
      src: '/assets/(.*)',
      headers: { 'cache-control': 'public, max-age=31536000, immutable' },
      continue: true,
    },
    // With a real API, the browser's /api calls go straight to it.
    ...(backend ? [{ src: '/api/(.*)', dest: `${backend}/api/$1` }] : []),
    { handle: 'filesystem' },
    { src: '/(.*)', dest: '/ssr?__path=/$1' },
  ],
});
console.log(backend ? `Built for the API at ${backend}` : 'Built as a preview (no API)');
