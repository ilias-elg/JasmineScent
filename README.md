# Jasmina Scent

Perfume and decant store for Morocco. French by default, prices in dirhams (DH), cash on delivery.

```
apps/storefront   customer site (React + Vite SSR)      milestone 4+
apps/admin        CMS (separate app)                    milestone 9+
apps/api          Express + Mongoose API
packages/shared   validation, enums, money and phone helpers
```

## Run locally

Requires Node 22 or newer.

```
npm install
npm run dev:api
```

With no `.env`, the API starts a throwaway in-memory MongoDB (the first run downloads the MongoDB binary).
Check http://localhost:4000/api/health.

For data that survives restarts, run `npm run db:dev` in its own terminal, copy `.env.example` to `.env`
and set `MONGODB_URI` to the line it prints.

## Checks

```
npm test
npm run lint
```
