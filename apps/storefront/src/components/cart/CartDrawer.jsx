import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { cart, useCart } from '../../lib/cart.js';
import { useQuote } from '../../lib/useQuote.js';
import { Button } from '../ui/Button.jsx';
import { Lines, Totals } from './Lines.jsx';

/** The basket sliding in from the side. */
export function CartDrawer({ lang }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const { items, open } = useCart();
  const { quote, failed } = useQuote(items, { lang, enabled: open });
  const { pathname } = useLocation();

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  useEffect(() => cart.close(), [pathname]);

  return (
    <dialog
      ref={ref}
      onClose={cart.close}
      onClick={(event) => (event.target === ref.current || event.target.closest('a')) && cart.close()}
      aria-label={t('cart')}
      className="my-0 ms-auto me-0 h-dvh max-h-none w-full max-w-lg bg-ivory p-0 text-charcoal backdrop:bg-charcoal/50"
    >
      {open && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-charcoal/30 px-6 py-4">
            <h2 className="text-4xl italic">{t('cart')}</h2>
            <button type="button" onClick={cart.close} aria-label={t('close')} className="-me-2 p-2">
              <X strokeWidth={1.25} />
            </button>
          </div>
          <div className="grow overflow-y-auto px-6">
            {!items.length && <p className="py-12 text-center font-display text-3xl">{t('emptyCart')}</p>}
            {failed && (
              <p role="alert" className="py-6 font-semibold text-red-800">
                {t('quoteFailed')}
              </p>
            )}
            {items.length > 0 && quote && <Lines lines={quote.lines} lang={lang} />}
          </div>
          <div className="border-t border-charcoal/30 p-6">
            {items.length > 0 && quote ? (
              <>
                <Totals quote={quote} />
                <Button to={`/${lang}/commande`} className="mt-4 w-full">
                  {t('checkout')}
                </Button>
                <Button to={`/${lang}/panier`} variant="outline" className="mt-3 w-full">
                  {t('viewCart')}
                </Button>
              </>
            ) : (
              <Button to={`/${lang}/collections`} className="w-full">
                {t('discover')}
              </Button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
