import { formatMAD } from '@jasmina/shared';
import { Link } from 'react-router';
import { useData } from '../api.js';
import { Page, Pager, SearchBox, formatDate, useListQuery } from '../ui.jsx';

export function Customers() {
  const [query, setQuery] = useListQuery();
  const { data, error } = useData('/admin/customers', query);
  return (
    <Page title="Clients" error={error}>
      <div className="mb-4 flex">
        <SearchBox
          value={query.q ?? ''}
          onSearch={(q) => setQuery({ q })}
          placeholder="Nom, téléphone, ville"
        />
      </div>
      {data && (
        <>
          <p className="mb-3">
            {data.total} acheteurs · {data.accounts} comptes Google
          </p>
          <div className="card overflow-x-auto p-0">
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Ville</th>
                  <th>Commandes</th>
                  <th>Livré</th>
                  <th>Dernière</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.phone}>
                    <td>
                      <strong>{row.name}</strong>
                      {row.hasAccount && <span className="label ms-2 text-gold-ink">Compte</span>}
                      <span className="block text-sm">
                        {row.phone} {row.email}
                      </span>
                    </td>
                    <td>{row.city}</td>
                    <td>
                      <Link
                        className="underline"
                        to={`/commandes?q=${encodeURIComponent(row.phone.slice(4))}`}
                      >
                        {row.orders}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap">{formatMAD(row.spentCents)}</td>
                    <td className="whitespace-nowrap">{formatDate(row.lastOrderAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Pager page={data?.page} pages={data?.pages} query={query} />
    </Page>
  );
}
