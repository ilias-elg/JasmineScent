import { m } from 'framer-motion';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router';

const ICON = 'inline-flex size-11 items-center justify-center transition-colors hover:text-gold-ink';

function NavItems({ items, className, itemClass }) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item.href}>
          <NavLink
            to={item.href}
            className={({ isActive }) => `${itemClass} ${isActive ? 'border-gold' : 'border-transparent'}`}
          >
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

/** Full-screen menu for small screens. A native dialog traps focus and closes on Escape. */
function MobileMenu({ open, onClose, items, storeName }) {
  const { t } = useTranslation();
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={t('menu')}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-ivory p-0 text-charcoal"
    >
      {open && (
        <m.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="container-maison flex h-full flex-col"
        >
          <div className="flex h-20 items-center justify-between border-b border-gold/50">
            <span className="font-display text-2xl">{storeName}</span>
            <button type="button" className={ICON} onClick={onClose} aria-label={t('closeMenu')}>
              <X strokeWidth={1.25} />
            </button>
          </div>
          <nav aria-label={t('mainNavigation')}>
            <NavItems
              items={items}
              className="divide-y divide-gold/30"
              itemClass="block border-s-2 py-5 ps-3 font-display text-3xl"
            />
          </nav>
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

  return (
    <header className="sticky top-0 z-40 border-b border-gold/40 bg-ivory/95 backdrop-blur-sm">
      <div className="container-maison grid h-20 grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex items-center">
          <button
            type="button"
            className={`${ICON} -ms-3 lg:hidden`}
            onClick={() => setOpen(true)}
            aria-label={t('openMenu')}
            aria-expanded={open}
          >
            <Menu strokeWidth={1.25} />
          </button>
          <nav aria-label={t('mainNavigation')} className="hidden lg:block">
            <NavItems
              items={settings.navigation}
              className="flex gap-8"
              itemClass="label border-b py-2 hover:border-gold"
            />
          </nav>
        </div>
        <Link to={`/${lang}`} className="font-display text-[1.6rem] whitespace-nowrap sm:text-3xl">
          {settings.storeName}
        </Link>
        <div className="-me-3 flex items-center justify-end">
          <Link to={`/${lang}/recherche`} className={ICON} aria-label={t('search')}>
            <Search size={20} strokeWidth={1.25} />
          </Link>
          <Link to={`/${lang}/compte`} className={`${ICON} max-sm:hidden`} aria-label={t('account')}>
            <User size={20} strokeWidth={1.25} />
          </Link>
          <Link to={`/${lang}/panier`} className={ICON} aria-label={t('cart')}>
            <ShoppingBag size={20} strokeWidth={1.25} />
          </Link>
        </div>
      </div>
      <MobileMenu
        open={open}
        onClose={() => setOpen(false)}
        items={settings.navigation}
        storeName={settings.storeName}
      />
    </header>
  );
}
