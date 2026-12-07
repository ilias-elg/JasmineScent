// A page written in the admin: about, policies, questions, and contact with its form.
import { contactSchema } from '@jasmina/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLoaderData, useRouteLoaderData } from 'react-router';
import { Button } from '../components/ui/Button.jsx';
import { Field } from '../components/ui/Field.jsx';
import { localeFromPath } from '../i18n/index.js';
import { api, load } from '../lib/api.js';
import { faqJsonLd } from '../lib/jsonLd.js';

export async function pageLoader({ request, params }) {
  const lang = localeFromPath(new URL(request.url).pathname);
  const key = params.slug === 'faq' ? 'faq' : `page:${params.slug}`;
  const content = await load(`/content/${key}`, { request, params: { lang } });
  return { slug: params.slug, content };
}

export function pageMeta({ content }) {
  return {
    title: content.seo.title || content.title,
    description:
      content.seo.description ||
      content.body
        .replace(/[#\s]+/g, ' ')
        .trim()
        .slice(0, 155),
    image: content.seo.ogImage,
    noindex: content.seo.noindex,
    jsonLd: content.faq.length ? [faqJsonLd(content.faq)] : [],
  };
}

/** Plain text with blank lines between paragraphs, "## " headings and "- " lists. No HTML. */
function Body({ text }) {
  return text
    .split(/\n\s*\n/)
    .filter((block) => block.trim())
    .map((block, i) => {
      if (block.startsWith('## ')) {
        return (
          <h2 key={i} className="pt-6 text-3xl italic sm:text-4xl">
            {block.slice(3)}
          </h2>
        );
      }
      const lines = block.split('\n');
      if (lines.every((line) => line.startsWith('- '))) {
        return (
          <ul key={i} className="list-disc ps-6">
            {lines.map((line, n) => (
              <li key={n}>{line.slice(2)}</li>
            ))}
          </ul>
        );
      }
      return (
        <p key={i} className="whitespace-pre-line">
          {block}
        </p>
      );
    });
}

function ContactForm() {
  const { t } = useTranslation();
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');

  async function send(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (!values.phone) delete values.phone;
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      const fields = Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], true]));
      setErrors(fields);
      setStatus('');
      form.elements[Object.keys(fields)[0]]?.focus();
      return;
    }
    setErrors({});
    setStatus('sending');
    try {
      await api.post('/contact', values);
      form.reset();
      setStatus('messageSent');
    } catch (error) {
      setStatus(error.response?.data?.error?.code === 'preview' ? 'messagePreview' : 'messageFailed');
    }
  }

  const field = (name, props) => (
    <Field
      name={name}
      label={t(
        name === 'phone' ? 'phoneOptional' : name === 'email' ? 'emailLabel' : `contactFields.${name}`,
      )}
      error={errors[name] && t(`contactErrors.${name}`)}
      {...props}
    />
  );

  return (
    <form onSubmit={send} noValidate className="mt-12 grid gap-6 sm:grid-cols-2">
      {field('name', { autoComplete: 'name', maxLength: 100, className: 'sm:col-span-2' })}
      {field('email', { type: 'email', autoComplete: 'email' })}
      {field('phone', { type: 'tel', autoComplete: 'tel' })}
      {field('message', { as: 'textarea', rows: 5, maxLength: 2000, className: 'sm:col-span-2' })}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={status === 'sending'}>
          {t(status === 'sending' ? 'sending' : 'sendMessage')}
        </Button>
        <p role="status" className="mt-4 font-semibold">
          {status && status !== 'sending' ? t(status) : ''}
        </p>
      </div>
    </form>
  );
}

function Contact({ contact }) {
  const whatsapp = contact.whatsapp.replace(/\D/g, '');
  const links = [
    contact.email && [contact.email, `mailto:${contact.email}`],
    contact.phone && [contact.phone, `tel:${contact.phone.replace(/\s/g, '')}`],
    whatsapp && ['WhatsApp', `https://wa.me/${whatsapp}`],
  ].filter(Boolean);
  return (
    <>
      {(links.length > 0 || contact.address) && (
        <ul className="mt-10 space-y-2 font-display text-2xl">
          {links.map(([label, href]) => (
            <li key={href}>
              <a className="underline" href={href} dir="ltr">
                {label}
              </a>
            </li>
          ))}
          {contact.address && <li>{contact.address}</li>}
        </ul>
      )}
      <ContactForm />
    </>
  );
}

export function ContentPage() {
  const { slug, content } = useLoaderData();
  const { settings } = useRouteLoaderData('root');
  return (
    <article className="container-maison py-14 lg:py-20">
      <div className="mx-auto max-w-3xl">
        <h1 className="border-b border-charcoal pb-6 text-5xl sm:text-7xl">{content.title}</h1>
        <div className="mt-10 space-y-5 text-lg leading-relaxed text-smoke">
          <Body text={content.body} />
        </div>
        {content.faq.length > 0 && (
          <div className="mt-10 border-b border-charcoal/30">
            {content.faq.map((item) => (
              <details key={item.question} className="border-t border-charcoal/30">
                <summary className="cursor-pointer py-5 font-display text-2xl">{item.question}</summary>
                <p className="pb-5 text-smoke">{item.answer}</p>
              </details>
            ))}
          </div>
        )}
        {slug === 'contact' && <Contact key={slug} contact={settings.contact} />}
      </div>
    </article>
  );
}
