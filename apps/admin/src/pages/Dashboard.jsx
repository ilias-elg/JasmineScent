import { formatMAD } from '@jasmina/shared';
import { Link } from 'react-router';
import { useData } from '../api.js';
import { Page } from '../ui.jsx';
import { OrderTable } from './Orders.jsx';

const Stat = ({ label, value, to }) => (
  <Link to={to} className="card block">
    <p className="label">{label}</p>
    <p className="mt-2 font-display text-4xl lining-nums">{value}</p>
  </Link>
);

export function Dashboard() {
  const { data, error } = useData('/admin/stats');
  return (
    <Page title="Tableau de bord" error={error}>
      {data && (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="À confirmer" value={data.byStatus.pending ?? 0} to="/commandes?status=pending" />
            <Stat label="Commandes (30 jours)" value={data.month.count} to="/commandes" />
            <Stat label="Montant (30 jours)" value={formatMAD(data.month.totalCents)} to="/commandes" />
            <Stat label="Produits en ligne" value={data.products} to="/produits" />
          </div>
          {data.placeholders > 0 && (
            <p className="bg-champagne p-4 font-semibold">
              {data.placeholders} produits ont encore un stock provisoire. Saisissez les quantités réelles.
            </p>
          )}
          <section>
            <h2 className="mb-3 text-2xl">Dernières commandes</h2>
            {data.recent.length ? (
              <OrderTable orders={data.recent} />
            ) : (
              <p>Aucune commande pour le moment.</p>
            )}
          </section>
          <section>
            <h2 className="mb-3 text-2xl">Stock bas</h2>
            {data.lowStock.length ? (
              <ul className="card divide-y divide-charcoal/15">
                {data.lowStock.map((row) => (
                  <li key={`${row.id}${row.label}`} className="flex justify-between gap-4 py-2">
                    <Link className="underline" to={`/produits/${row.id}`}>
                      {row.name} · {row.label}
                    </Link>
                    <strong>{row.stock}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Rien à signaler.</p>
            )}
          </section>
          <p>{data.subscribers} adresses inscrites à la lettre d’information.</p>
        </div>
      )}
    </Page>
  );
}
