import { formatMAD } from '@jasmina/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useRouteLoaderData } from 'react-router';
import { Totals } from '../components/cart/Lines.jsx';
import { Button } from '../components/ui/Button.jsx';
import { localeFromPath } from '../i18n/index.js';
import { RECEIPT_KEY } from './Checkout.jsx';

/** The receipt stays in this tab only: an order number alone never shows anyone's details. */
export function Confirmation() {
  const { t } = useTranslation();
  const lang = localeFromPath(useLocation().pathname);
  const { settings } = useRouteLoaderData('root');
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    try {
      setReceipt(JSON.parse(sessionStorage.getItem(RECEIPT_KEY)));
    } catch {
      setReceipt(null);
    }
  }, []);

  return (
    <div className="container-maison max-w-3xl py-16 lg:py-24">
      <h1 className="text-5xl leading-[0.95] sm:text-7xl">{t(receipt ? 'thanks' : 'noReceipt')}</h1>
      {receipt && (
        <>
          <p className="label mt-8 border-t border-charcoal pt-4">
            {t('orderNumber')} <bdi dir="ltr">{receipt.number}</bdi>
          </p>
          <p className="mt-4 text-lg">{t('confirmationText', { phone: receipt.customer.phone })}</p>
          {settings.shipping.deliveryEstimate && <p className="mt-2">{settings.shipping.deliveryEstimate}</p>}
          <ul className="my-8 border-y border-charcoal/30 py-4">
            {receipt.items.map((item) => (
              <li key={`${item.name}${item.variantLabel}`} className="flex justify-between gap-4 py-1">
                <span>
                  {item.quantity} × {item.name} ({item.variantLabel})
                </span>
                <span className="font-medium whitespace-nowrap">{formatMAD(item.lineTotalCents)}</span>
              </li>
            ))}
          </ul>
          <Totals quote={receipt} />
        </>
      )}
      <Button to={`/${lang}`} variant="outline" className="mt-10">
        {t('backHome')}
      </Button>
    </div>
  );
}
