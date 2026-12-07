# Storefront

Server-rendered React (Vite SSR). `npm run dev` for development, `npm run build` then `npm start` for
production. Needs the API running at `BACKEND_URL` (default http://localhost:4000).

## Hosted preview (Vercel)

Project root directory: `apps/storefront`. Without `BACKEND_URL` the deployment is a preview: it shows the
content saved in `hosting/preview-data.json` (refresh it with `npm run snapshot`) and is marked `noindex`.
Set `BACKEND_URL` to the hosted API to make it live.
