import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion';
import { useMemo } from 'react';
import { I18nextProvider } from 'react-i18next';
import { createI18n } from './i18n/index.js';

export function App({ lang, children }) {
  const i18n = useMemo(() => createI18n(lang), [lang]);
  return (
    <I18nextProvider i18n={i18n}>
      {/* Transform animations are switched off for people who ask for reduced motion. */}
      <MotionConfig reducedMotion="user">
        <LazyMotion features={domAnimation} strict>
          {children}
        </LazyMotion>
      </MotionConfig>
    </I18nextProvider>
  );
}
