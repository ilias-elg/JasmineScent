import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { api, errorText } from '../api.js';
import { Check, Field, LanguagePicker, Rows, Saved, Section, useForm, useSave } from '../fields.jsx';
import { Page } from '../ui.jsx';

const SECTIONS = {
  hero: 'Couverture',
  marquee: 'Défilé des marques',
  collections: 'Sommaire des collections',
  featured: 'Sélection',
  bestsellers: 'Meilleures ventes',
  women: 'Rubrique femme',
  men: 'Rubrique homme',
  families: 'Familles olfactives',
  miniatures: 'Miniatures',
  story: 'Notre histoire',
  why_us: 'Pourquoi nous',
  decant_guide: 'Guide des formats',
  testimonials: 'Avis clients',
  faq: 'Questions fréquentes',
  newsletter: 'Lettre d’information',
};
const WITH_COLLECTION = ['hero', 'story', 'women', 'men', 'miniatures'];

const text = () => ({ fr: '', ar: '', en: '' });
const ITEMS = {
  decant_guide: [{ size: '', title: text(), text: text() }, 'Ajouter un format'],
  why_us: [{ title: text(), text: text() }, 'Ajouter un argument'],
  testimonials: [{ quote: text(), author: '' }, 'Ajouter un avis (réel uniquement)'],
  faq: [{ question: text(), answer: text() }, 'Ajouter une question'],
};
const ITEM_LABELS = {
  size: 'Format',
  title: 'Titre',
  text: 'Texte',
  question: 'Question',
  answer: 'Réponse',
  quote: 'Avis',
  author: 'Nom',
};

const empty = (key) => ({
  title: { ...text(), fr: key.replace(/^page:/, '').replaceAll('-', ' ') },
  body: text(),
  published: false,
  sections: [],
  faq: [],
  seo: { title: text(), description: text(), ogImage: '', noindex: false },
});

function HomeSection({ section, path, editor, collections }) {
  const { set, text: input, localized, check } = editor;
  const [blank, addLabel] = ITEMS[section.type] ?? [];
  return (
    <details className="grow">
      <summary className="cursor-pointer py-2 font-semibold">
        {SECTIONS[section.type]}
        {!section.enabled && ' (masquée)'}
      </summary>
      <div className="grid gap-3 py-3">
        <Check label="Affichée" {...check(`${path}.enabled`)} />
        <Field label="Surtitre">
          <input {...localized(`${path}.eyebrow`)} />
        </Field>
        <Field label="Titre">
          <input {...localized(`${path}.title`)} />
        </Field>
        <Field label="Texte">
          <textarea {...localized(`${path}.text`)} rows={3} />
        </Field>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Bouton">
            <input {...localized(`${path}.ctaLabel`)} />
          </Field>
          <Field label="Adresse du bouton">
            <input {...input(`${path}.ctaHref`)} placeholder="/fr/…" />
          </Field>
        </div>
        {WITH_COLLECTION.includes(section.type) && (
          <Field label="Collection montrée">
            <select
              className="control"
              value={section.data.collection ?? ''}
              onChange={(event) => set(`${path}.data.collection`, event.target.value)}
            >
              <option value="">—</option>
              {collections.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        {section.type === 'hero' && (
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Saison">
              <input {...localized(`${path}.data.season`)} />
            </Field>
            <Field label="Légende">
              <input {...localized(`${path}.data.caption`)} />
            </Field>
          </div>
        )}
        {blank && (
          <Rows
            items={section.data.items ?? []}
            onChange={(items) => set(`${path}.data.items`, items)}
            blank={blank}
            addLabel={addLabel}
          >
            {(_, i) =>
              Object.entries(blank).map(([key, value]) => (
                <input
                  key={key}
                  {...(typeof value === 'string' ? input : localized)(`${path}.data.items.${i}.${key}`)}
                  aria-label={ITEM_LABELS[key]}
                  placeholder={ITEM_LABELS[key]}
                />
              ))
            }
          </Rows>
        )}
      </div>
    </details>
  );
}

function Editor({ contentKey, initial, collections }) {
  const editor = useForm(initial);
  const { form, setForm, set, text: input, localized, check, lang, setLang } = editor;
  const [status, run] = useSave();
  const isHome = contentKey === 'home';

  const save = (event) => {
    event.preventDefault();
    run(async () => {
      const body = { ...form };
      delete body.key;
      const { data } = await api.put(`/admin/content/${contentKey}`, body);
      setForm(data);
    });
  };

  return (
    <form onSubmit={save} noValidate>
      <Page
        title={form.title.fr || contentKey}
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
        <div className="space-y-5">
          <Section title="Page">
            <Check label="En ligne" {...check('published')} />
            <Field label="Titre">
              <input {...localized('title')} />
            </Field>
            {contentKey.startsWith('page:') && (
              <Field label="Texte (une ligne vide sépare les paragraphes, « ## » commence un intertitre)">
                <textarea {...localized('body')} rows={16} />
              </Field>
            )}
          </Section>

          {isHome && (
            <Section title="Rubriques de l’accueil, dans l’ordre">
              <Rows items={form.sections} onChange={(sections) => set('sections', sections)}>
                {(section, i) => (
                  <HomeSection
                    section={section}
                    path={`sections.${i}`}
                    editor={editor}
                    collections={collections}
                  />
                )}
              </Rows>
            </Section>
          )}

          {contentKey === 'faq' && (
            <Section title="Questions et réponses">
              <Rows
                items={form.faq}
                onChange={(faq) => set('faq', faq)}
                blank={{ question: text(), answer: text() }}
                addLabel="Ajouter une question"
              >
                {(_, i) => (
                  <>
                    <input {...localized(`faq.${i}.question`)} aria-label="Question" placeholder="Question" />
                    <textarea {...localized(`faq.${i}.answer`)} aria-label="Réponse" rows={3} />
                  </>
                )}
              </Rows>
            </Section>
          )}

          <Section title="Référencement">
            <Field label="Titre pour les moteurs de recherche">
              <input {...localized('seo.title')} />
            </Field>
            <Field label="Description pour les moteurs de recherche">
              <textarea {...localized('seo.description')} rows={2} />
            </Field>
            <Field label="Image de partage (adresse)">
              <input {...input('seo.ogImage')} />
            </Field>
            <Check label="Ne pas référencer cette page" {...check('seo.noindex')} />
          </Section>
        </div>
      </Page>
    </form>
  );
}

export function ContentEdit() {
  const { key } = useParams();
  const [state, setState] = useState({ key: '', content: null, collections: [], error: '' });

  useEffect(() => {
    Promise.all([
      api.get('/admin/content'),
      api.get(`/admin/content/${key}`).catch((error) => {
        // An unknown address is a page about to be written.
        if (error.response?.status === 404) return { data: empty(key) };
        throw error;
      }),
    ])
      .then(([list, content]) =>
        setState({ key, content: content.data, collections: list.data.collections, error: '' }),
      )
      .catch((error) => setState({ key, content: null, collections: [], error: errorText(error) }));
  }, [key]);

  if (state.key !== key || !state.content) return <Page title="Contenu" error={state.error} />;
  return <Editor key={key} contentKey={key} initial={state.content} collections={state.collections} />;
}
