// One page for every list of products: everything, a collection, a house, or a search.
import { PRODUCT_SORTS } from '@jasmina/shared';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Form, useLoaderData, useLocation, useNavigate, useNavigation } from 'react-router';
import { FilterDrawer } from '../components/catalog/FilterDrawer.jsx';
import { Pagination } from '../components/catalog/Pagination.jsx';
import { ProductCard } from '../components/product/ProductCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { localeFromPath } from '../i18n/index.js';
import { load } from '../lib/api.js';
import { LIST_KEYS, filtersFrom, toSearch } from '../lib/catalog.js';

export const listingLoader =
  (kind) =>
  async ({ request, params }) => {
    const url = new URL(request.url);
    const lang = localeFromPath(url.pathname);
    const filters = filtersFrom(url.searchParams);
    const fixed = { lang, ...(kind === 'collection' && { collection: params.slug }) };
    if (kind === 'brand') fixed.brand = params.slug;
    const query = { ...filters, ...fixed };
    const group = { collection: 'collections', brand: 'brands' }[kind];
    const [info, list, facets] = await Promise.all([
      group ? load(`/${group}/${params.slug}`, { request, params: { lang } }) : null,
      load('/products', { request, params: query }),
      load('/products/facets', { request, params: query }),
    ]);
    return { kind, info, list, facets, filters, pathname: url.pathname };
  };

export function listingMeta({ kind, info, filters, pathname, list }, { origin, settings, lang, t }) {
  const filtered = Object.keys(filters).some((key) => key !== 'page');
  const title = info?.seo.title || info?.name || t(kind === 'search' ? 'search' : 'collections');
  const crumbs = [
    [settings.storeName, `/${lang}`],
    [title, pathname],
  ];
  return {
    title: list.page > 1 ? `${title} (${t('pageNumber', { page: list.page })})` : title,
    description: info?.seo.description || info?.description,
    image: info?.image?.url,
    canonical: list.page > 1 ? `${pathname}?page=${list.page}` : pathname,
    // Filtered and search views are for people, not for the index.
    noindex: filtered || kind === 'search' || info?.seo.noindex,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map(([name, path], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name,
          item: new URL(path, origin).href,
        })),
      },
    ],
  };
}

function SearchForm({ q }) {
  const { t } = useTranslation();
  return (
    <Form method="get" role="search" className="mt-8 flex max-w-2xl items-end gap-3 border-b border-charcoal">
      <input
        // A new address resets the field to what was searched.
        key={q}
        type="search"
        name="q"
        defaultValue={q}
        maxLength={80}
        aria-label={t('search')}
        placeholder={t('searchPlaceholder')}
        className="min-w-0 grow bg-transparent py-3 font-display text-3xl italic outline-offset-0"
      />
      <button type="submit" aria-label={t('search')} className="p-3">
        <Search strokeWidth={1.25} />
      </button>
    </Form>
  );
}

function ActiveFilters({ filters, facets, hide, onChange }) {
  const { t } = useTranslation();
  const brandName = (slug) => facets.brand.find((b) => b.value === slug)?.label ?? slug;
  const names = { gender: 'genders', family: 'families', type: 'types' };
  const chips = LIST_KEYS.filter((key) => !hide.includes(key)).flatMap((key) =>
    (filters[key]?.split(',') ?? []).map((value) => ({
      id: `${key}-${value}`,
      label: key === 'brand' ? brandName(value) : t(`${names[key]}.${value}`),
      next: {
        ...filters,
        [key]: filters[key]
          .split(',')
          .filter((v) => v !== value)
          .join(','),
      },
    })),
  );
  for (const [key, label] of [
    ['available', 'inStockOnly'],
    ['minPrice', 'min'],
    ['maxPrice', 'max'],
  ]) {
    if (!filters[key]) continue;
    const text = key === 'available' ? t(label) : `${t(label)} ${filters[key]} DH`;
    chips.push({ id: key, label: text, next: { ...filters, [key]: '' } });
  }
  if (!chips.length) return null;
  return (
    <ul className="flex flex-wrap gap-2 pt-4">
      {chips.map((chip) => (
        <li key={chip.id}>
          <button
            type="button"
            onClick={() => onChange({ ...chip.next, page: '' })}
            className="label inline-flex min-h-9 items-center gap-2 border border-charcoal/40 px-3"
          >
            <span className="sr-only">{t('remove')} </span>
            {chip.label}
            <X size={14} strokeWidth={1.25} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Listing() {
  const { kind, info, list, facets, filters } = useLoaderData();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const loading = useNavigation().state !== 'idle';
  const [open, setOpen] = useState(false);
  const lang = localeFromPath(useLocation().pathname);
  const hide = kind === 'brand' ? ['brand'] : [];
  const apply = (next) => {
    setOpen(false);
    navigate({ search: toSearch({ ...next, page: '' }) });
  };
  const title = info?.name ?? (kind === 'search' ? t('search') : t('collections'));
  const sorts = PRODUCT_SORTS.filter((s) => s !== 'relevance' || filters.q);

  return (
    <div className="container-maison pt-6 pb-20">
      <p className="label flex justify-between border-b border-charcoal/30 pb-3">
        <span>{t(`listingKind.${kind}`)}</span>
        <span>{t('references', { count: list.total })}</span>
      </p>
      <header className="py-10 lg:py-16">
        <h1 className="text-5xl leading-[0.95] sm:text-7xl lg:text-8xl">{title}</h1>
        {info?.description && <p className="mt-6 max-w-xl text-lg text-smoke">{info.description}</p>}
        {kind === 'search' && <SearchForm q={filters.q ?? ''} />}
      </header>

      <div className="flex items-center justify-between gap-4 border-y border-charcoal/30">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="label inline-flex min-h-12 items-center gap-2"
        >
          <SlidersHorizontal size={16} strokeWidth={1.25} />
          {t('filters')}
        </button>
        <label className="label flex items-center gap-2">
          <span className="max-sm:sr-only">{t('sortBy')}</span>
          <select
            value={filters.sort ?? (filters.q ? 'relevance' : 'featured')}
            onChange={(event) => apply({ ...filters, sort: event.target.value })}
            className="min-h-12 bg-transparent font-display text-xl tracking-normal normal-case"
          >
            {sorts.map((sort) => (
              <option key={sort} value={sort}>
                {t(`sorts.${sort}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ActiveFilters filters={filters} facets={facets} hide={hide} onChange={apply} />

      {list.items.length ? (
        <ul
          className={`mt-10 grid grid-cols-2 gap-x-5 gap-y-14 transition-opacity lg:grid-cols-4 lg:gap-x-10 ${loading ? 'opacity-50' : ''}`}
        >
          {list.items.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} lang={lang} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="py-24 text-center">
          <h2 className="text-4xl italic">{t('noResults')}</h2>
          <Button variant="outline" className="mt-8" onClick={() => navigate({ search: '' })}>
            {t('clearFilters')}
          </Button>
        </div>
      )}
      <Pagination page={list.page} pages={list.pages} filters={filters} />
      <FilterDrawer
        open={open}
        onClose={() => setOpen(false)}
        facets={facets}
        filters={filters}
        hide={hide}
        onApply={apply}
      />
    </div>
  );
}
