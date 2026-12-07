import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

function Column({ title, children }) {
  return (
    <div>
      <h2 className="label mb-5 font-sans text-champagne">{title}</h2>
      <ul className="space-y-3 text-ivory/80">{children}</ul>
    </div>
  );
}

const linkClass = 'transition-colors hover:text-champagne';

const External = ({ href, children }) => (
  <li>
    <a className={linkClass} href={href} rel="noopener" target="_blank">
      {children}
    </a>
  </li>
);

export function Footer({ settings, lang }) {
  const { t } = useTranslation();
  const { contact, social, navigation, pages, storeName, shipping } = settings;
  const whatsapp = contact.whatsapp.replace(/\D/g, '');
  const socials = Object.entries(social).filter(([, url]) => url);
  const hasContact = Boolean(contact.email || contact.phone || whatsapp);

  return (
    <footer className="bg-charcoal text-ivory">
      <div className="container-maison grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-display text-4xl">{storeName}</p>
          {shipping.deliveryEstimate && (
            <p className="mt-4 max-w-xs text-ivory/70">{shipping.deliveryEstimate}</p>
          )}
        </div>
        <Column title={t('menu')}>
          {navigation.map((item) => (
            <li key={item.href}>
              <Link className={linkClass} to={item.href}>
                {item.label}
              </Link>
            </li>
          ))}
        </Column>
        {pages.length > 0 && (
          <Column title={t('information')}>
            {pages.map((page) => (
              <li key={page.slug}>
                <Link className={linkClass} to={`/${lang}/pages/${page.slug}`}>
                  {page.title}
                </Link>
              </li>
            ))}
          </Column>
        )}
        {(hasContact || socials.length > 0) && (
          <Column title={hasContact ? t('contact') : t('follow')}>
            {contact.email && (
              <li>
                <a className={linkClass} href={`mailto:${contact.email}`}>
                  {contact.email}
                </a>
              </li>
            )}
            {contact.phone && (
              <li>
                <a className={linkClass} href={`tel:${contact.phone.replace(/\s/g, '')}`}>
                  <bdi dir="ltr">{contact.phone}</bdi>
                </a>
              </li>
            )}
            {whatsapp && <External href={`https://wa.me/${whatsapp}`}>WhatsApp</External>}
            {socials.map(([name, url]) => (
              <External key={name} href={url}>
                <span className="capitalize">{name}</span>
              </External>
            ))}
          </Column>
        )}
      </div>
      <div className="container-maison label border-t border-ivory/15 py-6 text-ivory/60">© {storeName}</div>
    </footer>
  );
}
