import { DEFAULT_LOCALE, LOCALES } from '@jasmina/shared';
import { createInstance } from 'i18next';
import ar from './ar.json';
import en from './en.json';
import fr from './fr.json';

// Interface text only. Shop content comes from the CMS, and the owner chooses which languages are open.
const resources = { fr: { translation: fr }, ar: { translation: ar }, en: { translation: en } };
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
