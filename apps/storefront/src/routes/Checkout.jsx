import { checkoutSchema, formatMAD } from '@jasmina/shared';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useRouteLoaderData } from 'react-router';
import { Totals } from '../components/cart/Lines.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field } from '../components/ui/Field.jsx';
import { localeFromPath } from '../i18n/index.js';
import { api } from '../lib/api.js';
import { cart, useCart } from '../lib/cart.js';
import { useMe } from '../lib/useMe.js';
import { useQuote } from '../lib/useQuote.js';

export const RECEIPT_KEY = 'jasmina-receipt';
const PROBLEMS = { out_of_stock: 'orderStock', preview: 'orderPreview', failed: 'orderFailed' };

/** The form's flat fields in the shape the API expects. Empty optional fields are left out. */
function toOrder(values, items) {
  const optional = (key) => (values[key]?.trim() ? { [key]: values[key] } : {});
  return {
    items,
    customer: { fullName: values.fullName, phone: values.phone, ...optional('email') },
    shippingAddress: { city: values.city, address: values.address, ...optional('notes') },
    paymentMethod: values.paymentMethod,
    ...optional('couponCode'),
  };
}

function Legend({ number, children }) {
  return (
    <legend className="float-start mb-5 flex w-full items-baseline gap-4 border-t border-charcoal pt-4">
      <span className="font-display text-3xl text-gold-ink italic">{number}</span>
      <span className="font-display text-3xl">{children}</span>
    </legend>
  );
}

export function Checkout() {
  const { t } = useTranslation();
  const lang = localeFromPath(useLocation().pathname);
  const navigate = useNavigate();
  const { settings } = useRouteLoaderData('root');
  const { items } = useCart();
  const [city, setCity] = useState('');
  // The fee depends on the city, so the quote follows what was typed once the field is left.
  const [quoteCity, setQuoteCity] = useState('');
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState('');
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [version, setVersion] = useState(0);
  const { quote, loading, failed } = useQuote(items, { lang, city: quoteCity, couponCode: applied, version });
  const methods = ['cod', 'online'].filter((method) => settings.payments[method]);
  const { user } = useMe();
  const formRef = useRef(null);

  // A signed-in customer finds their details filled in, without overwriting anything already typed.
  useEffect(() => {
    if (!user) return;
    const known = { fullName: user.name, phone: user.phone, email: user.email, address: user.address };
    for (const [name, value] of Object.entries(known)) {
      const input = formRef.current?.elements[name];
      if (input && !input.value && value) input.value = value;
    }
    if (user.city) {
      setCity((typed) => typed || user.city);
      setQuoteCity((typed) => typed || user.city);
    }
  }, [user]);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const order = toOrder({ ...Object.fromEntries(new FormData(form)), couponCode: applied }, items);
    const parsed = checkoutSchema.safeParse(order);
    if (!parsed.success) {
      const fields = Object.fromEntries(parsed.error.issues.map((i) => [i.path.at(-1), true]));
      setErrors(fields);
      form.elements[Object.keys(fields)[0]]?.focus();
      return;
    }
    setErrors({});
    setStatus('sending');
    try {
      const { data } = await api.post('/orders', order);
      sessionStorage.setItem(RECEIPT_KEY, JSON.stringify(data));
      await navigate(`/${lang}/commande/confirmation`);
      cart.clear();
    } catch (error) {
      const reason = error.response?.data?.error?.code ?? '';
      setStatus(PROBLEMS[reason] || reason.startsWith('coupon_') ? reason : 'failed');
      // Ask again, so the summary shows what changed.
      setVersion((v) => v + 1);
    }
  }

  const field = (name, props) => (
    <Field
      name={name}
      label={t(`fields.${name}`)}
      error={errors[name] ? t(`fieldErrors.${name}`) : undefined}
      {...props}
    />
  );
  const message = status.startsWith('coupon_')
    ? `couponProblems.${status.slice('coupon_'.length)}`
    : PROBLEMS[status];

  if (!items.length && status !== 'sending') {
    return (
      <div className="container-maison py-24 text-center">
        <h1 className="text-5xl">{t('emptyCart')}</h1>
        <Button to={`/${lang}/collections`} className="mt-8">
          {t('discover')}
        </Button>
      </div>
    );
  }

  return (
    <div className="container-maison py-12 lg:py-20">
      <h1 className="mb-10 text-5xl sm:text-7xl">{t('checkoutTitle')}</h1>
      <form ref={formRef} onSubmit={submit} noValidate className="grid gap-12 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-7">
          <fieldset>
            <Legend number="01">{t('yourDetails')}</Legend>
            <div className="clear-both grid gap-5 sm:grid-cols-2">
              {field('fullName', { autoComplete: 'name', required: true, className: 'sm:col-span-2' })}
              {field('phone', {
                type: 'tel',
                autoComplete: 'tel',
                required: true,
                placeholder: '06 12 34 56 78',
              })}
              {field('email', { type: 'email', autoComplete: 'email' })}
            </div>
          </fieldset>
          <fieldset>
            <Legend number="02">{t('deliveryTitle')}</Legend>
            <div className="clear-both grid gap-5">
              {field('city', {
                autoComplete: 'address-level2',
                required: true,
                list: 'cities',
                value: city,
                onChange: (event) => setCity(event.target.value),
                onBlur: () => setQuoteCity(city.trim()),
              })}
              <datalist id="cities">
                {settings.shipping.cityFees.map((entry) => (
                  <option key={entry.city} value={entry.city} />
                ))}
              </datalist>
              {field('address', { autoComplete: 'street-address', required: true })}
              {field('notes', { as: 'textarea', rows: 2 })}
              {settings.shipping.deliveryEstimate && <p>{settings.shipping.deliveryEstimate}</p>}
            </div>
          </fieldset>
          <fieldset>
            <Legend number="03">{t('paymentTitle')}</Legend>
            <div className="clear-both space-y-3">
              {methods.map((method, i) => (
                <label
                  key={method}
                  className="flex cursor-pointer items-center gap-4 border border-charcoal/40 p-4"
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method}
                    defaultChecked={i === 0}
                    className="size-5 accent-charcoal"
                  />
                  <span>
                    <span className="block font-semibold">{t(`payment.${method}`)}</span>
                    <span className="text-sm">{t(`payment.${method}Text`)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <aside className="self-start bg-beige p-6 lg:sticky lg:top-32 lg:col-span-4 lg:col-start-9">
          <h2 className="mb-4 text-3xl italic">{t('summary')}</h2>
          {failed && (
            <p role="alert" className="font-semibold text-red-800">
              {t('quoteFailed')}
            </p>
          )}
          {quote && (
            <>
              <ul className="mb-4 border-b border-charcoal/30 pb-4">
                {quote.lines.map((line) => (
                  <li key={`${line.productId}:${line.variantId}`} className="flex justify-between gap-4 py-1">
                    <span>
                      {line.quantity} × {line.name} ({line.variantLabel})
                      {line.issue && (
                        <span className="block text-sm font-semibold text-red-800">
                          {t(`issues.${line.issue}`, { count: line.maxQuantity })}
                        </span>
                      )}
                    </span>
                    <span className="font-medium whitespace-nowrap">{formatMAD(line.lineTotalCents)}</span>
                  </li>
                ))}
              </ul>
              <div className="mb-4 flex items-end gap-3">
                <Field
                  label={t('promoCode')}
                  value={code}
                  onChange={(event) => setCode(event.target.value.toUpperCase())}
                  // Enter applies the code; it must not send the whole order.
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    event.preventDefault();
                    setApplied(code.trim());
                  }}
                  maxLength={40}
                  className="grow"
                />
                <Button variant="outline" className="px-4" onClick={() => setApplied(code.trim())}>
                  {t('apply')}
                </Button>
              </div>
              {quote.coupon?.problem && (
                <p role="alert" className="mb-3 text-sm font-semibold text-red-800">
                  {t(`couponProblems.${quote.coupon.problem}`)}
                </p>
              )}
              <Totals quote={quote} />
              {!quote.ready && (
                <Button to={`/${lang}/panier`} variant="outline" className="mt-4 w-full">
                  {t('fixCart')}
                </Button>
              )}
            </>
          )}
          <Button
            type="submit"
            className="mt-6 w-full"
            disabled={status === 'sending' || loading || !quote?.ready}
          >
            {status === 'sending' ? t('sending') : t('placeOrder')}
          </Button>
          <p role="alert" className="mt-3 font-semibold text-red-800">
            {message ? t(message) : ''}
          </p>
        </aside>
      </form>
    </div>
  );
}
