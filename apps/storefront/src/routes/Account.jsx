import { formatMAD, profileSchema } from '@jasmina/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useSearchParams } from 'react-router';
import { Button } from '../components/ui/Button.jsx';
import { Field } from '../components/ui/Field.jsx';
import { localeFromPath } from '../i18n/index.js';
import { api } from '../lib/api.js';
import { useMe } from '../lib/useMe.js';

const PROVIDER_LINK =
  'label inline-flex min-h-12 w-full items-center justify-center border border-blush px-8 text-blush transition-colors hover:bg-blush hover:text-charcoal';

/** Google, GitHub or an email and password. All three lead to the same account when the email matches. */
function SignIn({ lang, failed, onSignedIn }) {
  const { t } = useTranslation();
  const [providers, setProviders] = useState({ google: false, github: false });
  const [mode, setMode] = useState('signIn');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api
      .get('/auth/providers')
      .then(({ data }) => setProviders(data))
      .catch(() => {});
  }, []);

  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post(mode === 'signUp' ? '/auth/register' : '/auth/login', values);
      onSignedIn(data.user);
    } catch (e) {
      const code = e.response?.data?.error?.code;
      setError(
        code === 'bad_credentials'
          ? 'badCredentials'
          : code === 'email_taken'
            ? 'emailTaken'
            : code === 'validation_error'
              ? 'authInvalid'
              : 'signInFailed',
      );
    } finally {
      setBusy(false);
    }
  }

  const next = encodeURIComponent(`/${lang}/compte`);
  const signUp = mode === 'signUp';
  const message = error ?? (failed ? 'signInFailed' : null);
  return (
    <div className="max-w-md">
      <p className="text-lg">{t('signInText')}</p>
      {message && (
        <p role="alert" className="mt-4 font-semibold text-red-300">
          {t(message)}
        </p>
      )}
      <form key={mode} onSubmit={submit} noValidate className="mt-8 space-y-5">
        {signUp && <Field name="name" label={t('authName')} autoComplete="name" required />}
        <Field name="email" type="email" label={t('authEmail')} autoComplete="email" required />
        <Field
          name="password"
          type="password"
          label={t('authPassword')}
          autoComplete={signUp ? 'new-password' : 'current-password'}
          minLength={signUp ? 8 : undefined}
          required
        />
        {signUp && <p className="text-sm text-ivory/70">{t('passwordHint')}</p>}
        <Button type="submit" disabled={busy}>
          {t(signUp ? 'signUpSubmit' : 'signInSubmit')}
        </Button>
      </form>
      <button
        type="button"
        className="mt-5 text-sm underline underline-offset-4"
        onClick={() => {
          setError(null);
          setMode(signUp ? 'signIn' : 'signUp');
        }}
      >
        {t(signUp ? 'toSignIn' : 'toSignUp')}
      </button>
      {(providers.google || providers.github) && (
        <>
          <p className="label my-8 flex items-center gap-4 text-ivory/70 before:h-px before:flex-1 before:bg-ivory/30 after:h-px after:flex-1 after:bg-ivory/30">
            {t('orWith')}
          </p>
          <div className="flex flex-col gap-3">
            {/* Full page loads: the provider's screen replaces ours. */}
            {providers.google && (
              <a href={`/api/auth/google?next=${next}`} className={PROVIDER_LINK}>
                {t('continueWithGoogle')}
              </a>
            )}
            {providers.github && (
              <a href={`/api/auth/github?next=${next}`} className={PROVIDER_LINK}>
                {t('continueWithGithub')}
              </a>
            )}
          </div>
        </>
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
      <h2 className="border-t border-ivory pt-4 text-4xl italic">{t('myOrders')}</h2>
      {failed && (
        <p role="alert" className="mt-6 font-semibold text-red-300">
          {t('ordersFailed')}
        </p>
      )}
      {orders?.length === 0 && <p className="mt-6">{t('noOrders')}</p>}
      <ul>
        {orders?.map((order) => (
          <li key={order.number} className="border-b border-ivory/30 py-5">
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
      <h2 className="border-t border-ivory pt-4 text-4xl italic">{t('myDetails')}</h2>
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
      {!loading && !user && (
        <SignIn lang={lang} failed={search.get('connexion') === 'echec'} onSignedIn={setUser} />
      )}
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
