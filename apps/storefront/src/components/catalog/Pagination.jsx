import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toSearch } from '../../lib/catalog.js';

/** Real links, so every page can be reached by a crawler. */
export function Pagination({ page, pages, filters }) {
  const { t } = useTranslation();
  if (pages < 2) return null;
  const to = (n) => ({ search: toSearch({ ...filters, page: n > 1 ? String(n) : '' }) });
  return (
    <nav aria-label={t('pagination')} className="mt-16 flex justify-center border-t border-charcoal/30 pt-6">
      <ol className="flex flex-wrap items-center gap-2">
        {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
          <li key={n}>
            <Link
              to={to(n)}
              aria-current={n === page ? 'page' : undefined}
              className={`inline-flex size-11 items-center justify-center font-display text-2xl italic ${n === page ? 'border-b border-charcoal' : 'text-smoke'}`}
            >
              {n}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
