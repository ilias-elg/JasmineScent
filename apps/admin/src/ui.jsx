import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';

export const STATUS = {
  pending: 'En attente',
  confirmed: 'Confirmée',
  preparing: 'En préparation',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
  returned: 'Retournée',
};
export const PAYMENT = {
  unpaid: 'Non payée',
  pending: 'En cours',
  paid: 'Payée',
  failed: 'Échouée',
  refunded: 'Remboursée',
};

const TONES = {
  pending: 'bg-champagne',
  delivered: 'bg-emerald-100',
  cancelled: 'bg-red-100',
  returned: 'bg-red-100',
};

export const Badge = ({ status }) => (
  <span className={`inline-block px-2 py-1 text-sm font-semibold ${TONES[status] ?? 'bg-beige'}`}>
    {STATUS[status]}
  </span>
);

export const formatDate = (value) =>
  new Intl.DateTimeFormat('fr', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

export function Page({ title, actions, error, children }) {
  // Names the browser tab, and tells screen readers where they are.
  useEffect(() => {
    document.title = `${title} · Administration`;
  }, [title]);
  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-charcoal pb-3">
        <h1 className="text-4xl">{title}</h1>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </header>
      {error && (
        <p role="alert" className="mb-4 bg-red-100 p-3 font-semibold text-red-900">
          {error}
        </p>
      )}
      {children}
    </>
  );
}

export const Labelled = ({ label, className = '', children }) => (
  <label className={`block ${className}`}>
    <span className="label mb-1 block">{label}</span>
    {children}
  </label>
);

/** Search box and page links that live in the address. */
export function useListQuery() {
  const [search, setSearch] = useSearchParams();
  const query = Object.fromEntries(search);
  const set = (next) =>
    setSearch(Object.fromEntries(Object.entries({ ...query, page: '', ...next }).filter(([, v]) => v)));
  return [query, set];
}

export function SearchBox({ value, onSearch, placeholder }) {
  return (
    <form
      role="search"
      className="flex grow gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(new FormData(event.currentTarget).get('q').trim());
      }}
    >
      <input
        key={value}
        name="q"
        type="search"
        defaultValue={value}
        className="control"
        aria-label={placeholder}
        placeholder={placeholder}
      />
      <button type="submit" className="btn">
        Chercher
      </button>
    </form>
  );
}

export function Pager({ page, pages, query }) {
  if (!pages || pages < 2) return null;
  const to = (n) => ({ search: new URLSearchParams({ ...query, page: n }).toString() });
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-center gap-4">
      {page > 1 && (
        <Link className="btn btn-outline" to={to(page - 1)}>
          Précédent
        </Link>
      )}
      <span className="font-semibold">
        {page} / {pages}
      </span>
      {page < pages && (
        <Link className="btn btn-outline" to={to(page + 1)}>
          Suivant
        </Link>
      )}
    </nav>
  );
}
