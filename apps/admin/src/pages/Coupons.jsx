import { toCents } from '@jasmina/shared';
import { useState } from 'react';
import { api, useData } from '../api.js';
import { Check, Field, Saved, Section, useForm, useSave } from '../fields.jsx';
import { Page } from '../ui.jsx';

const dirhams = (cents) => (cents ? String(cents / 100) : '');
// Days are the owner's own: reading the UTC date would move them by one on every save.
const day = (value) => (value ? new Date(value).toLocaleDateString('en-CA') : '');
const instant = (value, time) => (value ? new Date(`${value}T${time}`).toISOString() : null);

const toForm = (c) => ({
  code: c?.code ?? '',
  type: c?.type ?? 'percent',
  value: c ? String(c.type === 'fixed' ? c.value / 100 : c.value) : '',
  minimum: dirhams(c?.minSubtotalCents),
  startsAt: day(c?.startsAt),
  endsAt: day(c?.endsAt),
  maxUses: c?.maxUses ? String(c.maxUses) : '',
  active: c?.active ?? true,
});

const fromForm = (f) => ({
  code: f.code,
  type: f.type,
  value: f.type === 'fixed' ? (toCents(f.value) ?? 0) : Number(f.value),
  minSubtotalCents: toCents(f.minimum) ?? 0,
  startsAt: instant(f.startsAt, '00:00:00'),
  // The last day counts in full.
  endsAt: instant(f.endsAt, '23:59:59'),
  maxUses: f.maxUses ? Number(f.maxUses) : null,
  active: f.active,
});

function Editor({ coupon, onSaved }) {
  const { form, text, check } = useForm(toForm(coupon));
  const [status, run] = useSave();
  const save = (event) => {
    event.preventDefault();
    run(async () => {
      const body = fromForm(form);
      const { data } = coupon
        ? await api.put(`/admin/coupons/${coupon.id}`, body)
        : await api.post('/admin/coupons', body);
      onSaved(data);
    });
  };

  return (
    <form onSubmit={save} noValidate>
      <Section title={coupon ? `Code ${coupon.code}` : 'Nouveau code'}>
        {status.error && (
          <p role="alert" className="bg-red-100 p-3 font-semibold text-red-900">
            {status.error}
          </p>
        )}
        <Saved saved={status.saved} />
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Code">
            <input {...text('code')} />
          </Field>
          <Field label="Remise">
            <select {...text('type')}>
              <option value="percent">En pourcentage</option>
              <option value="fixed">Montant en DH</option>
            </select>
          </Field>
          <Field label={form.type === 'fixed' ? 'Montant (DH)' : 'Pourcentage'}>
            <input {...text('value')} inputMode="decimal" />
          </Field>
          <Field label="Panier minimum (DH)">
            <input {...text('minimum')} inputMode="decimal" />
          </Field>
          <Field label="À partir du">
            <input {...text('startsAt')} type="date" />
          </Field>
          <Field label="Jusqu’au">
            <input {...text('endsAt')} type="date" />
          </Field>
          <Field label="Utilisations maximum">
            <input {...text('maxUses')} inputMode="numeric" />
          </Field>
        </div>
        <Check label="Actif" {...check('active')} />
        <button type="submit" className="btn" disabled={status.busy}>
          Enregistrer
        </button>
      </Section>
    </form>
  );
}

export function Coupons() {
  const { data, error, reload } = useData('/admin/coupons');
  const [selected, setSelected] = useState(null);

  return (
    <Page
      title="Codes promo"
      error={error}
      actions={
        <button type="button" className="btn" onClick={() => setSelected(null)}>
          Nouveau code
        </button>
      }
    >
      <div className="space-y-5">
        <Editor
          key={selected?.id ?? 'new'}
          coupon={selected}
          onSaved={(coupon) => {
            setSelected(coupon);
            reload();
          }}
        />
        <div className="card overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Remise</th>
                <th>Utilisé</th>
                <th>Actif</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((coupon) => (
                <tr key={coupon.id}>
                  <td>
                    <button
                      type="button"
                      className="cursor-pointer font-semibold underline"
                      onClick={() => setSelected(coupon)}
                    >
                      {coupon.code}
                    </button>
                  </td>
                  <td>{coupon.type === 'percent' ? `${coupon.value} %` : `${coupon.value / 100} DH`}</td>
                  <td>
                    {coupon.usedCount}
                    {coupon.maxUses ? ` / ${coupon.maxUses}` : ''}
                  </td>
                  <td>{coupon.active ? 'Oui' : 'Non'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Page>
  );
}
