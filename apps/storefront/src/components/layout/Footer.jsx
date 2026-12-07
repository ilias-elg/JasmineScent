import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

function Column({ title, children }) {
  return (
    <div>
      <h2 className="label mb-5 border-t border-charcoal/30 pt-3 font-sans text-gold-ink">{title}</h2>
      <ul className="space-y-2 font-display text-2xl">{children}</ul>
    </div>
  );
}

const linkClass = 'break-words hover:italic';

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
    <footer className="overflow-hidden border-t border-charcoal/30 bg-beige/55">
      <div className="container-maison grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <p className="max-w-xs font-display text-2xl italic">{shipping.deliveryEstimate}</p>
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
      {/* The sign-off: the name as wide as the page. */}
      <div className="container-maison">
        <p
          aria-hidden="true"
          className="border-t border-charcoal pt-4 pb-8 text-center font-display text-[13.5vw] leading-[0.9] whitespace-nowrap italic min-[90rem]:text-[12rem]"
        >
          {storeName}
        </p>
        <p className="label border-t border-charcoal/30 py-5 text-smoke">© {storeName}</p>
      </div>
    </footer>
  );
}
