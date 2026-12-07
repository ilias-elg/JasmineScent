import { toCents } from '@jasmina/shared';
import { useState } from 'react';
import { api, useData } from '../api.js';
import { Check, Field, LanguagePicker, Rows, Saved, Section, useForm, useSave } from '../fields.jsx';
import { Page } from '../ui.jsx';

const text = () => ({ fr: '', ar: '', en: '' });
const dirhams = (cents) => (cents === null || cents === undefined ? '' : String(cents / 100));

const toForm = (s) => ({
  ...s,
  shipping: {
    ...s.shipping,
    defaultFeeCents: dirhams(s.shipping.defaultFeeCents),
    freeThresholdCents: dirhams(s.shipping.freeThresholdCents),
    cityFees: s.shipping.cityFees.map((c) => ({ city: c.city, feeCents: dirhams(c.feeCents) })),
  },
});

const fromForm = (f) => ({
  ...f,
  shipping: {
    ...f.shipping,
    defaultFeeCents: toCents(f.shipping.defaultFeeCents) ?? 0,
    freeThresholdCents: toCents(f.shipping.freeThresholdCents),
    cityFees: f.shipping.cityFees.map((c) => ({ city: c.city, feeCents: toCents(c.feeCents) ?? 0 })),
  },
});

const TO_CONFIRM = {
  'contact.email': 'e-mail',
  'contact.phone': 'téléphone',
  'contact.whatsapp': 'WhatsApp',
  social: 'réseaux sociaux',
  'shipping.defaultFeeCents': 'frais de livraison',
  'shipping.deliveryEstimate': 'délai de livraison',
  'announcement.messages': 'bandeau d’annonce',
  'seo.defaultDescription': 'description pour les moteurs de recherche',
};

function Editor({ initial }) {
  const {
    form,
    setForm,
    set,
    text: input,
    localized,
    check,
    lang,
    setLang,
  } = useForm(toForm(initial.settings));
  const [pending, setPending] = useState(initial.needsConfirmation);
  const [status, run] = useSave();

  const save = (event) => {
    event.preventDefault();
    run(async () => {
      const { data } = await api.put('/admin/settings', fromForm(form));
      setForm(toForm(data.settings));
      setPending(data.needsConfirmation);
    });
  };

  return (
    <form onSubmit={save} noValidate>
      <Page
        title="Réglages"
        error={status.error}
        actions={
          <>
            <LanguagePicker lang={lang} setLang={setLang} />
            <button type="submit" className="btn" disabled={status.busy}>
              Enregistrer
            </button>
          </>
        }
      >
        <Saved saved={status.saved} />
        {pending.length > 0 && (
          <p className="mb-5 bg-champagne p-4 font-semibold">
            Valeurs d’exemple à confirmer : {pending.map((p) => TO_CONFIRM[p] ?? p).join(', ')}.
          </p>
        )}
        <div className="space-y-5">
          <Section title="Langues de la boutique">
            <p>
              Le français est toujours proposé. Avant d’ouvrir une autre langue, traduisez vos textes : un
              texte non traduit s’affiche en français.
            </p>
            <div className="flex flex-wrap gap-6">
              {[
                ['ar', 'Arabe'],
                ['en', 'Anglais'],
              ].map(([code, label]) => (
                <Check
                  key={code}
                  label={label}
                  type="checkbox"
                  className="size-5 accent-charcoal"
                  checked={form.languages.includes(code)}
                  onChange={(event) =>
                    set(
                      'languages',
                      event.target.checked
                        ? [...form.languages, code]
                        : form.languages.filter((l) => l !== code),
                    )
                  }
                />
              ))}
            </div>
          </Section>

          <Section title="Boutique et contact">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Nom de la boutique">
                <input {...input('storeName')} />
              </Field>
              <Field label="E-mail">
                <input {...input('contact.email')} type="email" />
              </Field>
              <Field label="Téléphone">
                <input {...input('contact.phone')} />
              </Field>
              <Field label="WhatsApp (format +212…)">
                <input {...input('contact.whatsapp')} />
              </Field>
              <Field label="Adresse" className="md:col-span-2">
                <input {...localized('contact.address')} />
              </Field>
              {[
                ['instagram', 'Instagram'],
                ['facebook', 'Facebook'],
                ['tiktok', 'TikTok'],
              ].map(([key, label]) => (
                <Field key={key} label={`${label} (adresse https)`}>
                  <input {...input(`social.${key}`)} />
                </Field>
              ))}
            </div>
          </Section>

          <Section title="Livraison">
            <p>Le paiement se fait à la livraison.</p>
            <Check label="Paiement à la livraison activé" {...check('payments.codEnabled')} />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Frais par défaut (DH)">
                <input {...input('shipping.defaultFeeCents')} inputMode="decimal" />
              </Field>
              <Field label="Offerte à partir de (DH, vide = jamais)">
                <input {...input('shipping.freeThresholdCents')} inputMode="decimal" />
              </Field>
              <Field label="Délai annoncé" className="md:col-span-2">
                <input {...localized('shipping.deliveryEstimate')} />
              </Field>
            </div>
            <h3 className="label">Frais par ville</h3>
            <Rows
              items={form.shipping.cityFees}
              onChange={(v) => set('shipping.cityFees', v)}
              blank={{ city: '', feeCents: '' }}
              addLabel="Ajouter une ville"
            >
              {(_, i) => (
                <div className="grid grid-cols-2 gap-2">
                  <input {...input(`shipping.cityFees.${i}.city`)} aria-label="Ville" placeholder="Ville" />
                  <input
                    {...input(`shipping.cityFees.${i}.feeCents`)}
                    aria-label="Frais en DH"
                    placeholder="DH"
                    inputMode="decimal"
                  />
                </div>
              )}
            </Rows>
          </Section>

          <Section title="Bandeau d’annonce">
            <Check label="Afficher le bandeau" {...check('announcement.enabled')} />
            <Rows
              items={form.announcement.messages}
              onChange={(v) => set('announcement.messages', v)}
              blank={text()}
              addLabel="Ajouter un message"
            >
              {(_, i) => <input {...localized(`announcement.messages.${i}`)} aria-label="Message" />}
            </Rows>
          </Section>

          <Section title="Menu principal">
            <Rows
              items={form.navigation}
              onChange={(v) => set('navigation', v)}
              blank={{ label: text(), href: '/fr/collections' }}
              addLabel="Ajouter un lien"
            >
              {(_, i) => (
                <div className="grid gap-2 md:grid-cols-2">
                  <input {...localized(`navigation.${i}.label`)} aria-label="Libellé" placeholder="Libellé" />
                  <input {...input(`navigation.${i}.href`)} aria-label="Adresse" placeholder="/fr/…" />
                </div>
              )}
            </Rows>
          </Section>

          <Section title="Référencement et robots d’IA">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Modèle de titre (%s = titre de la page)">
                <input {...input('seo.titleTemplate')} />
              </Field>
              <Field label="Titre par défaut">
                <input {...localized('seo.defaultTitle')} />
              </Field>
              <Field label="Description par défaut" className="md:col-span-2">
                <textarea {...localized('seo.defaultDescription')} rows={3} />
              </Field>
              <Field label="Image de partage (adresse)" className="md:col-span-2">
                <input {...input('seo.ogImage')} />
              </Field>
              <Field label="Code de vérification Google">
                <input {...input('seo.googleVerification')} />
              </Field>
              <Field label="Code de vérification Bing">
                <input {...input('seo.bingVerification')} />
              </Field>
            </div>
            <h3 className="label">Robots d’intelligence artificielle autorisés</h3>
            <Rows
              items={form.seo.aiCrawlers}
              onChange={(v) => set('seo.aiCrawlers', v)}
              blank={{ agent: '', allow: true }}
              addLabel="Ajouter un robot"
            >
              {(_, i) => (
                <div className="flex gap-4">
                  <input {...input(`seo.aiCrawlers.${i}.agent`)} aria-label="Nom du robot" />
                  <Check label="Autorisé" {...check(`seo.aiCrawlers.${i}.allow`)} />
                </div>
              )}
            </Rows>
          </Section>
        </div>
      </Page>
    </form>
  );
}

export function Settings() {
  const { data, error } = useData('/admin/settings');
  return data ? <Editor initial={data} /> : <Page title="Réglages" error={error} />;
}
