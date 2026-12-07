import { ORDER_TRANSITIONS, formatMAD } from '@jasmina/shared';
import { useState } from 'react';
import { useParams } from 'react-router';
import { api, errorText, useData } from '../api.js';
import { Badge, PAYMENT, Page, STATUS, formatDate } from '../ui.jsx';

const ACTIONS = {
  confirmed: 'Confirmer',
  preparing: 'Passer en préparation',
  shipped: 'Marquer expédiée',
  delivered: 'Marquer livrée',
  cancelled: 'Annuler',
  returned: 'Marquer retournée',
};

export function Order() {
  const { id } = useParams();
  const { data: order, error, reload } = useData(`/admin/orders/${id}`);
  const [note, setNote] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  async function update(change) {
    const final = ['cancelled', 'returned'].includes(change.status);
    if (final && !window.confirm(`${ACTIONS[change.status]} la commande ? Le stock sera remis en vente.`))
      return;
    setBusy(true);
    setFailure('');
    try {
      await api.patch(`/admin/orders/${id}`, { ...change, ...(note.trim() && { note: note.trim() }) });
      setNote('');
      reload();
    } catch (failed) {
      setFailure(errorText(failed));
    } finally {
      setBusy(false);
    }
  }

  if (!order) return <Page title="Commande" error={error} />;
  const whatsapp = order.customer.phone.replace(/\D/g, '');
  return (
    <Page title={order.number} error={failure} actions={<Badge status={order.status} />}>
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <section className="card overflow-x-auto">
            <table>
              <thead className="sr-only">
                <tr>
                  <th>Article</th>
                  <th>Quantité et prix</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.variantId}>
                    <td>
                      {item.name}
                      <span className="block text-sm">
                        {item.variantLabel} · {item.sku}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      {item.quantity} × {formatMAD(item.unitPriceCents)}
                    </td>
                    <td className="font-semibold whitespace-nowrap">{formatMAD(item.lineTotalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="mt-4 ms-auto max-w-xs">
              {[
                ['Sous-total', order.subtotalCents],
                order.discountCents > 0 && [`Remise ${order.couponCode}`, -order.discountCents],
                ['Livraison', order.shippingCents],
                ['Total', order.totalCents],
              ]
                .filter(Boolean)
                .map(([label, cents]) => (
                  <div key={label} className="flex justify-between py-1">
                    <dt>{label}</dt>
                    <dd className="font-semibold">{formatMAD(cents)}</dd>
                  </div>
                ))}
            </dl>
          </section>
          <section className="card">
            <h2 className="mb-3 text-2xl">Suivi</h2>
            <ol className="space-y-1">
              {order.history.map((entry, i) => (
                <li key={i}>
                  <strong>{STATUS[entry.status]}</strong> · {formatDate(entry.at)}
                  {entry.note && <span> · {entry.note}</span>}
                </li>
              ))}
            </ol>
          </section>
        </div>
        <div className="space-y-5">
          <section className="card">
            <h2 className="mb-2 text-2xl">Client</h2>
            <p className="font-semibold">{order.customer.fullName}</p>
            <p>
              <a className="underline" href={`tel:${order.customer.phone}`}>
                {order.customer.phone}
              </a>{' '}
              ·{' '}
              <a className="underline" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener">
                WhatsApp
              </a>
            </p>
            {order.customer.email && <p>{order.customer.email}</p>}
            <p className="mt-3">
              {order.shippingAddress.address}
              <br />
              {order.shippingAddress.city}
            </p>
            {order.shippingAddress.notes && <p className="mt-2 italic">{order.shippingAddress.notes}</p>}
          </section>
          <section className="card space-y-3">
            <h2 className="text-2xl">Actions</h2>
            <textarea
              className="control"
              rows={2}
              maxLength={500}
              aria-label="Note interne"
              placeholder="Note interne (facultative)"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              {ORDER_TRANSITIONS[order.status].map((status) => (
                <button
                  key={status}
                  type="button"
                  disabled={busy}
                  className={`btn ${['cancelled', 'returned'].includes(status) ? 'btn-outline' : ''}`}
                  onClick={() => update({ status })}
                >
                  {ACTIONS[status]}
                </button>
              ))}
              {note.trim() && (
                <button type="button" className="btn btn-outline" disabled={busy} onClick={() => update({})}>
                  Ajouter la note
                </button>
              )}
            </div>
            <label className="block">
              <span className="label mb-1 block">Paiement</span>
              <select
                className="control"
                value={order.paymentStatus}
                disabled={busy}
                onChange={(event) => update({ paymentStatus: event.target.value })}
              >
                {Object.entries(PAYMENT).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </section>
        </div>
      </div>
    </Page>
  );
}
