import { formatMAD, profileSchema } from '@jasmina/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useSearchParams } from 'react-router';
import { Button } from '../components/ui/Button.jsx';
import { Field } from '../components/ui/Field.jsx';
import { localeFromPath } from '../i18n/index.js';
import { api } from '../lib/api.js';
import { useMe } from '../lib/useMe.js';

function SignIn({ lang, failed }) {
  const { t } = useTranslation();
  const [available, setAvailable] = useState(true);
  useEffect(() => {
    api
      .get('/auth/providers')
      .then(({ data }) => setAvailable(data.google))
      .catch(() => setAvailable(false));
  }, []);
  return (
    <div className="max-w-md">
      <p className="text-lg">{t('signInText')}</p>
      {failed && (
        <p role="alert" className="mt-4 font-semibold text-red-800">
          {t('signInFailed')}
        </p>
      )}
      {available ? (
        // A full page load: Google's screen replaces ours.
        <a
          href={`/api/auth/google?next=/${lang}/compte`}
          className="label mt-8 inline-flex min-h-12 items-center border border-charcoal bg-charcoal px-8 text-ivory"
        >
          {t('continueWithGoogle')}
        </a>
      ) : (
        <p className="mt-6 font-semibold">{t('signInUnavailable')}</p>
      )}
    </div>
  );
}

function Orders({ lang }) {
  const { t } = useTranslation();
  const [orders, setOrders] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api
      .get('/account/orders')
      .then(({ data }) => setOrders(data.items))
      .catch(() => setFailed(true));
  }, []);
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'long' });
  return (
    <section>
      <h2 className="border-t border-charcoal pt-4 text-4xl italic">{t('myOrders')}</h2>
      {failed && (
        <p role="alert" className="mt-6 font-semibold text-red-800">
          {t('ordersFailed')}
        </p>
      )}
      {orders?.length === 0 && <p className="mt-6">{t('noOrders')}</p>}
      <ul>
        {orders?.map((order) => (
          <li key={order.number} className="border-b border-charcoal/30 py-5">
            <p className="flex flex-wrap justify-between gap-2">
              <span className="label">
                <bdi dir="ltr">{order.number}</bdi>
              </span>
              <span className="font-semibold">{formatMAD(order.totalCents)}</span>
            </p>
            <p className="mt-1">
              {date.format(new Date(order.createdAt))} · <strong>{t(`orderStatus.${order.status}`)}</strong>
            </p>
            <p className="mt-1 text-sm">
              {order.items.map((i) => `${i.quantity} × ${i.name} (${i.variantLabel})`).join(', ')}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Profile({ user, onSaved }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState('idle');
  const [errors, setErrors] = useState({});

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) {
      const fields = Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], true]));
      setErrors(fields);
      setStatus('idle');
      form.elements[Object.keys(fields)[0]]?.focus();
      return;
    }
    setErrors({});
    try {
      const { data } = await api.put('/account/profile', values);
      onSaved(data.user);
      setStatus('saved');
    } catch {
      setStatus('saveFailed');
    }
  }

  const field = (name, props) => (
    <Field
      name={name}
      label={t(name === 'name' ? 'fields.fullName' : `fields.${name}`)}
      defaultValue={user[name]}
      error={errors[name] ? t(name === 'name' ? 'fieldErrors.fullName' : `fieldErrors.${name}`) : undefined}
      {...props}
    />
  );
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <h2 className="border-t border-charcoal pt-4 text-4xl italic">{t('myDetails')}</h2>
      <p>{user.email}</p>
      {field('name', { autoComplete: 'name' })}
      {field('phone', { type: 'tel', autoComplete: 'tel' })}
      {field('city', { autoComplete: 'address-level2' })}
      {field('address', { autoComplete: 'street-address' })}
      <Button type="submit">{t('save')}</Button>
      <p role="status">{status === 'idle' ? '' : t(status)}</p>
    </form>
  );
}

export function Account() {
  const { t } = useTranslation();
  const lang = localeFromPath(useLocation().pathname);
  const [search] = useSearchParams();
  const { loading, user, setUser } = useMe();

  async function signOut() {
    await api.post('/auth/logout').catch(() => {});
    setUser(null);
  }

  return (
    <div className="container-maison min-h-[50vh] py-12 lg:py-20">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-5xl sm:text-7xl">{t('account')}</h1>
        {user && (
          <Button variant="outline" onClick={signOut}>
            {t('signOut')}
          </Button>
        )}
      </header>
      {!loading && !user && <SignIn lang={lang} failed={search.get('connexion') === 'echec'} />}
      {user && (
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Orders lang={lang} />
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <Profile user={user} onSaved={setUser} />
          </div>
        </div>
      )}
    </div>
  );
}
