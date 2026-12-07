import { ORDER_STATUSES, formatMAD } from '@jasmina/shared';
import { Link } from 'react-router';
import { useData } from '../api.js';
import { Badge, PAYMENT, Page, Pager, STATUS, SearchBox, formatDate, useListQuery } from '../ui.jsx';

export function OrderTable({ orders }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table>
        <thead>
          <tr>
            <th>Commande</th>
            <th>Client</th>
            <th>Ville</th>
            <th>Total</th>
            <th>Statut</th>
            <th>Paiement</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <Link className="font-semibold underline" to={`/commandes/${order.id}`}>
                  {order.number}
                </Link>
                <span className="block text-sm whitespace-nowrap">{formatDate(order.createdAt)}</span>
              </td>
              <td>
                {order.customer.fullName}
                <span className="block text-sm">{order.customer.phone}</span>
              </td>
              <td>{order.city}</td>
              <td className="font-semibold whitespace-nowrap">{formatMAD(order.totalCents)}</td>
              <td>
                <Badge status={order.status} />
              </td>
              <td>{PAYMENT[order.paymentStatus]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Orders() {
  const [query, setQuery] = useListQuery();
  const { data, error } = useData('/admin/orders', query);
  return (
    <Page title="Commandes" error={error}>
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchBox
          value={query.q ?? ''}
          onSearch={(q) => setQuery({ q })}
          placeholder="Numéro, nom, téléphone"
        />
        <select
          className="control w-auto"
          aria-label="Statut"
          value={query.status ?? ''}
          onChange={(event) => setQuery({ status: event.target.value })}
        >
          <option value="">Tous les statuts</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS[status]}
            </option>
          ))}
        </select>
      </div>
      {data &&
        (data.items.length ? <OrderTable orders={data.items} /> : <p>Aucune commande ne correspond.</p>)}
      <Pager page={data?.page} pages={data?.pages} query={query} />
    </Page>
  );
}
