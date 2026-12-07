import { DEFAULT_LOCALE, LOCALES } from '@jasmina/shared';
import { createInstance } from 'i18next';
import fr from './fr.json';

// Interface text only. Shop content comes from the CMS.
// Arabic and English join this list (and the files here) when their translations exist.
const resources = { fr: { translation: fr } };
export const ACTIVE_LOCALES = LOCALES.filter((l) => l in resources);

export const localeFromPath = (pathname) => {
  const first = pathname.split('/')[1];
  return ACTIVE_LOCALES.includes(first) ? first : DEFAULT_LOCALE;
};

export const directionOf = (lang) => (lang === 'ar' ? 'rtl' : 'ltr');

export function createI18n(lang) {
  const instance = createInstance();
  instance.init({
    lng: lang,
    fallbackLng: DEFAULT_LOCALE,
    resources,
    initAsync: false,
    interpolation: { escapeValue: false },
  });
  return instance;
}
