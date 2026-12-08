import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { Lines, Totals } from '../components/cart/Lines.jsx';
import { Button } from '../components/ui/Button.jsx';
import { localeFromPath } from '../i18n/index.js';
import { useCart } from '../lib/cart.js';
import { useQuote } from '../lib/useQuote.js';

export function Cart() {
  const { t } = useTranslation();
  const lang = localeFromPath(useLocation().pathname);
  const { items, count } = useCart();
  const { quote, failed } = useQuote(items, { lang });

  return (
    <div className="container-maison py-12 lg:py-20">
      <h1 className="border-b border-ivory/30 pb-6 text-5xl sm:text-7xl">{t('cart')}</h1>
      {!items.length ? (
        <div className="py-20 text-center">
          <p className="font-display text-3xl">{t('emptyCart')}</p>
          <Button to={`/${lang}/collections`} className="mt-8">
            {t('discover')}
          </Button>
        </div>
      ) : (
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {failed && (
              <p role="alert" className="py-6 font-semibold text-red-300">
                {t('quoteFailed')}
              </p>
            )}
            {quote && <Lines lines={quote.lines} lang={lang} />}
          </div>
          {quote && (
            <aside className="self-start bg-blush/10 p-6 lg:col-span-4 lg:col-start-9 lg:mt-5">
              <p className="label mb-4">{t('articles', { count })}</p>
              <Totals quote={quote} />
              <Button to={`/${lang}/commande`} className="mt-6 w-full">
                {t('checkout')}
              </Button>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
