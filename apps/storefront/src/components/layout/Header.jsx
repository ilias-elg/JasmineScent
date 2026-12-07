import { m } from 'framer-motion';
import { Search, ShoppingBag, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router';
import { cart, useCart } from '../../lib/cart.js';
import { NightSky } from '../fx/ParticleField.jsx';

const LANGUAGE_NAMES = { fr: 'Français', ar: 'العربية', en: 'English' };
const ICON = 'inline-flex size-11 items-center justify-center transition-colors hover:text-gold-ink';
const WORDMARK = 'font-display leading-none italic tracking-tight whitespace-nowrap';
const numeral = (i) => String(i + 1).padStart(2, '0');

/**
 * Full-screen contents page: the numbered sections in large serif, everything else beside them.
 * A native dialog traps focus and closes on Escape.
 */
function Contents({ open, onClose, settings, lang }) {
  const { t } = useTranslation();
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const secondary = [
    { href: `/${lang}/collections`, label: t('collections') },
    ...settings.pages.map((page) => ({ href: `/${lang}/pages/${page.slug}`, label: page.title })),
    { href: `/${lang}/recherche`, label: t('search') },
    { href: `/${lang}/compte`, label: t('account') },
    { href: `/${lang}/panier`, label: t('cart') },
  ];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // Any link closes the menu, including the one for the page already open.
      onClick={(event) => event.target.closest('a') && onClose()}
      aria-label={t('menu')}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-charcoal p-0 text-ivory"
    >
      {open && <NightSky variant="rise" />}
      {open && (
        <m.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="fx-menu container-maison relative flex min-h-full flex-col pb-10"
        >
          <div className="flex h-20 shrink-0 items-center justify-between border-b border-ivory/30 lg:h-24">
            <span className={`${WORDMARK} text-3xl lg:text-5xl`}>{settings.storeName}</span>
            <button type="button" className={`${ICON} -me-3`} onClick={onClose} aria-label={t('closeMenu')}>
              <X strokeWidth={1} size={28} />
            </button>
          </div>
          <nav aria-label={t('index')} className="grid grow content-start gap-12 pt-8 lg:grid-cols-12">
            <ol className="lg:col-span-8">
              {settings.navigation.map((item, i) => (
                <li key={item.href} className="border-b border-ivory/20">
                  <Link to={item.href} className="flex items-baseline gap-5 py-4 hover:text-champagne">
                    <span aria-hidden="true" className="label text-champagne">
                      {numeral(i)}
                    </span>
                    <span className="font-display text-5xl hover:italic sm:text-7xl">{item.label}</span>
                  </Link>
                </li>
              ))}
            </ol>
            <ul className="space-y-4 lg:col-span-3 lg:col-start-10 lg:pt-8">
              {secondary.map((item) => (
                <li key={item.href}>
                  <Link to={item.href} className="font-display text-2xl hover:text-champagne">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {settings.languages.length > 1 && (
            <ul className="mt-10 flex gap-6 border-t border-ivory/30 pt-6">
              {settings.languages.map((code) => (
                <li key={code}>
                  {/* A full load: the whole page changes language and direction. */}
                  <a
                    href={`/${code}`}
                    lang={code}
                    hrefLang={code}
                    aria-current={code === lang ? 'true' : undefined}
                    className="font-display text-2xl hover:text-champagne aria-[current]:underline"
                  >
                    {LANGUAGE_NAMES[code]}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </m.div>
      )}
    </dialog>
  );
}

export function Header({ settings, lang }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  const { count } = useCart();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const check = () => setScrolled(window.scrollY > 60);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b border-charcoal/30 transition-[background-color,box-shadow] duration-500 ${
        scrolled ? 'bg-ivory/80 shadow-[0_8px_30px_rgb(183_110_121/0.18)] backdrop-blur-lg' : 'bg-ivory'
      }`}
    >
      <div className="container-maison flex h-20 items-center justify-between gap-3 lg:h-24">
        <Link to={`/${lang}`} className={`${WORDMARK} text-[2rem] sm:text-4xl lg:text-5xl`}>
          {settings.storeName}
        </Link>
        <div className="flex items-center">
          <nav aria-label={t('mainNavigation')} className="me-4 hidden xl:block">
            <ul className="flex gap-7">
              {settings.navigation.map((item, i) => (
                <li key={item.href}>
                  <NavLink to={item.href} className="fx-underline flex items-baseline gap-1.5 py-1">
                    <span aria-hidden="true" className="text-xs font-semibold text-gold-ink">
                      {numeral(i)}
                    </span>
                    <span className="font-display text-xl italic">{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <Link to={`/${lang}/recherche`} className={`${ICON} max-sm:hidden`} aria-label={t('search')}>
            <Search size={20} strokeWidth={1.25} />
          </Link>
          <Link to={`/${lang}/compte`} className={`${ICON} max-sm:hidden`} aria-label={t('account')}>
            <User size={20} strokeWidth={1.5} />
          </Link>
          <button
            type="button"
            onClick={cart.open}
            className={`${ICON} relative`}
            aria-label={count ? `${t('cart')} (${t('articles', { count })})` : t('cart')}
          >
            <ShoppingBag size={20} strokeWidth={1.5} />
            {count > 0 && (
              <span className="absolute end-0 top-0.5 min-w-5 rounded-full bg-charcoal px-1 text-center text-xs leading-5 font-semibold text-ivory">
                {count}
              </span>
            )}
          </button>
          <button
            type="button"
            className="label -me-1 ms-2 inline-flex h-11 items-center gap-3 border-s border-charcoal/30 ps-4"
            onClick={() => setOpen(true)}
            aria-expanded={open}
          >
            {t('menu')}
            <span aria-hidden="true" className="flex w-6 flex-col items-end gap-1.5">
              <span className="h-px w-6 bg-charcoal" />
              <span className="h-px w-4 bg-charcoal" />
            </span>
          </button>
        </div>
      </div>
      <Contents open={open} onClose={() => setOpen(false)} settings={settings} lang={lang} />
    </header>
  );
}
