import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, useLocation, useRouteError } from 'react-router';
import { NightSky } from '../components/fx/ParticleField.jsx';
import { Button } from '../components/ui/Button.jsx';
import { localeFromPath } from '../i18n/index.js';

function Message({ kind }) {
  const { t } = useTranslation();
  const lang = localeFromPath(useLocation().pathname);
  return (
    <section className="relative overflow-hidden bg-charcoal text-ivory">
      <NightSky variant="rise" />
      <div className="container-maison relative py-28 text-center">
        {kind === 'notFound' && (
          <p aria-hidden="true" className="fx-title fx-flicker font-display text-[9rem] leading-none">
            404
          </p>
        )}
        <h1 className="text-5xl sm:text-7xl">{t(`${kind}Title`)}</h1>
        <p className="mx-auto mt-6 max-w-md text-ivory/80">{t(`${kind}Text`)}</p>
        <Button to={`/${lang}`} variant="rose" className="mt-10">
          {t('backHome')}
        </Button>
      </div>
    </section>
  );
}

/** Shown inside the layout. */
export function PageError() {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return <Message kind={missing ? 'notFound' : 'error'} />;
}

/** Shown when the layout itself cannot load, for example when the API is unreachable. */
export function ErrorPage() {
  return (
    <main className="min-h-dvh pt-20">
      <Message kind="error" />
    </main>
  );
}
