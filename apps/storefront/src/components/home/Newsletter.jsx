import { newsletterSchema } from '@jasmina/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api.js';
import { Button } from '../ui/Button.jsx';
import { Field } from '../ui/Field.jsx';

const MESSAGES = {
  done: 'subscribed',
  invalid: 'emailInvalid',
  preview: 'previewOnly',
  failed: 'subscribeFailed',
};

export function Newsletter({ section }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState('idle');

  async function submit(event) {
    event.preventDefault();
    const parsed = newsletterSchema.safeParse({ email: new FormData(event.currentTarget).get('email') });
    if (!parsed.success) return setStatus('invalid');
    setStatus('sending');
    try {
      await api.post('/newsletter', parsed.data);
      setStatus('done');
    } catch (error) {
      setStatus(error.response?.data?.error?.code === 'preview' ? 'preview' : 'failed');
    }
  }

  return (
    <section className="border-t border-charcoal/30 bg-champagne/40">
      <div className="container-maison grid items-end gap-10 py-16 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-7">
          <h2 className="text-5xl leading-[0.95] italic sm:text-7xl">{section.title}</h2>
          {section.text && <p className="mt-5 max-w-md text-smoke">{section.text}</p>}
        </div>
        <form onSubmit={submit} noValidate className="lg:col-span-5">
          <Field
            label={t('emailLabel')}
            name="email"
            type="email"
            autoComplete="email"
            required
            error={status === 'invalid' ? t(MESSAGES.invalid) : undefined}
          />
          <Button type="submit" className="mt-5" disabled={status === 'sending'}>
            {section.ctaLabel || t('subscribe')}
          </Button>
          <p role="status" className="mt-4 text-sm">
            {status !== 'invalid' && MESSAGES[status] ? t(MESSAGES[status]) : ''}
          </p>
        </form>
      </div>
    </section>
  );
}
