# Jasmina Scent

Perfume and decant store for Morocco. French by default, prices in dirhams (DH), cash on delivery.

```
apps/storefront   customer site (React + Vite SSR)
apps/admin        CMS (separate app)                    milestone 9+
apps/api          Express + Mongoose API
packages/shared   validation, enums, money and phone helpers
```

## Run locally

Requires Node 22.22 or newer.

```
npm install
npm run dev:api          # terminal 1: API on http://localhost:4000
npm run dev:storefront   # terminal 2: site on http://localhost:5173
```

With no `.env`, the API starts a throwaway in-memory MongoDB seeded with the catalog (the first run
downloads the MongoDB binary). Check http://localhost:4000/api/health.

For data that survives restarts, run `npm run db:dev` in its own terminal, copy `.env.example` to `.env`
and set `MONGODB_URI` to the line it prints. Then run `npm run seed`.

## Catalog

```
npm run import:catalog   # current Shopify store -> apps/api/seed-data/catalog.json + apps/api/seed-images/
npm run seed             # catalog and sample content -> MONGODB_URI
```

Both can be re-run. The import rewrites `catalog.json` and skips photos already downloaded. The seed only
adds what is missing: it never overwrites a price, stock figure or text edited later, so a price change
made on Shopify after the first seed does not reach an existing database.

Photos are not committed. Run the import once on a new machine; without it the seed points at the
Shopify image addresses, which stop working if that store is closed. They must be uploaded to Cloudinary
before launch (milestone 9).

### Before launch

- **Enter real stock in the admin.** Shopify does not publish counts. Every size that was available has a
  placeholder stock of 10, sold-out sizes have 0, and all are flagged `stockIsPlaceholder`.
- **Confirm the sample settings and text**, marked `[Exemple à confirmer]`: delivery fee (35 DH) and delay,
  announcement bar, home page and About copy. Contact email, phone and WhatsApp are empty on purpose.
  Policy pages are unpublished until you write them.
- **Check the product details.** Brand, family, notes, year and perfumer were read from the store's French
  descriptions and left empty where the text does not state them (44 of the 58 products have no
  structured notes).

## Google sign-in

Customers never need an account to buy. To switch sign-in on:

1. In Google Cloud Console, create an OAuth client of type **Web application**.
2. Add the authorised redirect URIs, one per site:
   - `https://<storefront address>/api/auth/google/callback`
   - `https://<admin address>/api/auth/google/callback`
   - `http://localhost:5173/api/auth/google/callback` and `http://localhost:5174/...` for local work
3. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `ADMIN_EMAILS` (the Google addresses allowed into the
   admin) in the API's environment. Never put them in the repository.

## Needed from the owner

| When         | What                                                             |
| ------------ | ---------------------------------------------------------------- |
| Milestone 8  | Google Cloud OAuth client id and secret; admin email addresses   |
| Milestone 9  | Cloudinary account (cloud name, API key, secret)                 |
| Milestone 11 | Online payment provider, if any (cash on delivery needs nothing) |
| Milestone 14 | MongoDB Atlas connection string; Vercel and Render access        |

## Catalog API

All public, under `/api`. Add `?lang=fr|ar|en` for localized text (French is the fallback).

| Route                                                       | Returns                                                                                                                                                       |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /products`                                             | Paged list. `q`, `brand`, `category`, `collection`, `gender`, `type`, `family`, `minPrice`, `maxPrice` (DH), `available`, `featured`, `sort`, `page`, `limit` |
| `GET /products/facets`                                      | Filter counts for the same parameters                                                                                                                         |
| `GET /products/:slug`                                       | Product page data and related products                                                                                                                        |
| `GET /brands`, `/categories`, `/collections` (and `/:slug`) | Names, descriptions, images, SEO                                                                                                                              |

`sort`: `featured`, `bestsellers`, `newest`, `price_asc`, `price_desc`, `name`, `relevance`. Sold-out products
are always listed last.

## Checks

```
npm test
npm run lint
```
