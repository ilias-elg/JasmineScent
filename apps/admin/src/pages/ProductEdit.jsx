import { CONCENTRATIONS, FAMILY_KEYS, GENDERS, PRODUCT_TYPES, productInputSchema } from '@jasmina/shared';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api, errorText, useData } from '../api.js';
import { ImageList } from '../ImageList.jsx';
import { emptyProduct, emptyVariant, fromForm, toForm } from '../productForm.js';
import { Labelled, Page } from '../ui.jsx';

const NAMES = {
  women: 'Femme',
  men: 'Homme',
  unisex: 'Mixte',
  decant: 'Décant',
  miniature: 'Miniature',
  full_bottle: 'Flacon',
  pack: 'Pack',
  body_care: 'Soin du corps',
  edt: 'Eau de toilette',
  edp: 'Eau de parfum',
  parfum: 'Parfum',
  elixir: 'Élixir',
  floral: 'Floral',
  oriental: 'Oriental',
  woody: 'Boisé',
  fresh: 'Frais',
  gourmand: 'Gourmand',
  fruity: 'Fruité',
  chypre: 'Chypré',
  aromatic: 'Aromatique',
  spicy: 'Épicé',
  musky: 'Musqué',
};

const Section = ({ title, children }) => (
  <section className="card space-y-4">
    <h2 className="text-2xl">{title}</h2>
    {children}
  </section>
);

function Checks({ options, selected, onChange }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {options.map(({ id, name }) => (
        <label key={id} className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-charcoal"
            checked={selected.includes(id)}
            onChange={(event) =>
              onChange(event.target.checked ? [...selected, id] : selected.filter((value) => value !== id))
            }
          />
          {name}
        </label>
      ))}
    </div>
  );
}

function Editor({ id, initial, options, reloadOptions }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState({ busy: false, error: '', saved: false });

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const bind = (key, transform = (v) => v) => ({
    className: 'control',
    value: form[key] ?? '',
    onChange: (event) => set(key, transform(event.target.value)),
  });
  const bindIn = (key, sub) => ({
    className: 'control',
    value: form[key][sub] ?? '',
    onChange: (event) => set(key, { ...form[key], [sub]: event.target.value }),
  });
  const setVariant = (index, key, value) =>
    set(
      'variants',
      form.variants.map((v, i) => (i === index ? { ...v, [key]: value } : v)),
    );
  const choices = (values) => [
    <option key="" value="">
      —
    </option>,
    ...values.map((value) => (
      <option key={value} value={value}>
        {NAMES[value]}
      </option>
    )),
  ];

  async function addBrand() {
    const name = window.prompt('Nom de la nouvelle marque');
    if (!name?.trim()) return;
    try {
      const { data } = await api.post('/admin/brands', { name: name.trim() });
      await reloadOptions();
      set('brandId', data.id);
    } catch (error) {
      setStatus((s) => ({ ...s, error: errorText(error) }));
    }
  }

  async function save(event) {
    event.preventDefault();
    let body;
    try {
      body = fromForm(form);
    } catch {
      setStatus({ busy: false, saved: false, error: 'Un prix n’est pas un nombre valide.' });
      return;
    }
    const parsed = productInputSchema.safeParse(body);
    if (!parsed.success) {
      const where = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
      setStatus({ busy: false, saved: false, error: `Vérifiez ces champs : ${where}` });
      return;
    }
    setStatus({ busy: true, error: '', saved: false });
    let written = false;
    try {
      const { data } = id
        ? await api.put(`/admin/products/${id}`, body)
        : await api.post('/admin/products', body);
      written = true;
      const fresh = await api.get(`/admin/products/${data.id}`);
      setForm(toForm(fresh.data));
      setStatus({ busy: false, error: '', saved: true });
      if (!id) navigate(`/produits/${data.id}`, { replace: true });
    } catch (error) {
      // Saved but not read back: sending this form again would apply the stock change twice.
      setStatus(
        written
          ? {
              busy: false,
              saved: true,
              stale: true,
              error: 'Rechargez la page avant de modifier à nouveau.',
            }
          : { busy: false, saved: false, error: errorText(error) },
      );
    }
  }

  return (
    <form onSubmit={save} noValidate>
      <Page
        title={id ? form.name || 'Produit' : 'Nouveau produit'}
        error={status.error}
        actions={
          <button type="submit" className="btn" disabled={status.busy || status.stale}>
            {status.busy ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        }
      >
        <p role="status" className="mb-3 font-semibold text-emerald-800">
          {status.saved ? 'Produit enregistré.' : ''}
        </p>
        <div className="space-y-5">
          <Section title="Essentiel">
            <div className="grid gap-4 md:grid-cols-2">
              <Labelled label="Nom">
                <input {...bind('name')} />
              </Labelled>
              <Labelled label="Adresse de la page (vide = automatique)">
                <input {...bind('slug')} />
              </Labelled>
              <div className="flex items-end gap-2">
                <Labelled label="Marque" className="grow">
                  <select {...bind('brandId', (v) => v || null)}>
                    <option value="">—</option>
                    {options.brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </Labelled>
                <button type="button" className="btn btn-outline" onClick={addBrand}>
                  Ajouter
                </button>
              </div>
              <Labelled label="Catégorie">
                <select {...bind('categoryId', (v) => v || null)}>
                  <option value="">—</option>
                  {options.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Labelled>
              <Labelled label="Format">
                <select {...bind('type')}>
                  {PRODUCT_TYPES.map((value) => (
                    <option key={value} value={value}>
                      {NAMES[value]}
                    </option>
                  ))}
                </select>
              </Labelled>
              <Labelled label="Pour qui">
                <select {...bind('gender', (v) => v || null)}>{choices(GENDERS)}</select>
              </Labelled>
            </div>
            <fieldset>
              <legend className="label mb-2">Collections</legend>
              <Checks
                options={options.collections}
                selected={form.collectionIds}
                onChange={(v) => set('collectionIds', v)}
              />
            </fieldset>
            <div className="flex flex-wrap gap-6">
              {[
                ['active', 'En ligne'],
                ['featured', 'À la une'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    className="size-5 accent-charcoal"
                    checked={form[key]}
                    onChange={(event) => set(key, event.target.checked)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </Section>

          <Section title="Formats, prix et stock">
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>Format</th>
                    <th>ml</th>
                    <th>Prix (DH)</th>
                    <th>Ancien prix</th>
                    <th>Stock</th>
                    <th>En vente</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {form.variants.map((variant, i) => (
                    <tr key={variant.id ?? `new-${i}`}>
                      {[
                        ['label', 'Format', 'min-w-28'],
                        ['sizeMl', 'Contenance en ml', 'min-w-20'],
                        ['price', 'Prix', 'min-w-24'],
                        ['compareAt', 'Ancien prix', 'min-w-24'],
                        ['stock', 'Stock', 'min-w-20'],
                      ].map(([key, label, width]) => (
                        <td key={key}>
                          <input
                            className={`control ${width}`}
                            aria-label={`${label}, ligne ${i + 1}`}
                            inputMode={key === 'label' ? 'text' : 'decimal'}
                            value={variant[key]}
                            onChange={(event) => setVariant(i, key, event.target.value)}
                          />
                        </td>
                      ))}
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`En vente, ligne ${i + 1}`}
                          className="size-5 accent-charcoal"
                          checked={variant.active}
                          onChange={(event) => setVariant(i, 'active', event.target.checked)}
                        />
                      </td>
                      <td>
                        {/* A size already sold stays for the record: switch it off instead. */}
                        {!variant.id && form.variants.length > 1 && (
                          <button
                            type="button"
                            className="cursor-pointer underline"
                            onClick={() =>
                              set(
                                'variants',
                                form.variants.filter((_, n) => n !== i),
                              )
                            }
                          >
                            Retirer
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => set('variants', [...form.variants, emptyVariant()])}
            >
              Ajouter un format
            </button>
          </Section>

          <Section title="Images">
            <ImageList
              images={form.images}
              onChange={(change) => setForm((f) => ({ ...f, images: change(f.images) }))}
            />
          </Section>

          <Section title="Description">
            <Labelled label="Accroche">
              <input {...bindIn('shortDescription', 'fr')} maxLength={500} />
            </Labelled>
            <Labelled label="Description">
              <textarea {...bindIn('description', 'fr')} rows={7} />
            </Labelled>
          </Section>

          <Section title="Profil olfactif">
            <div className="grid gap-4 md:grid-cols-3">
              {[
                ['top', 'Notes de tête'],
                ['heart', 'Notes de cœur'],
                ['base', 'Notes de fond'],
              ].map(([key, label]) => (
                <Labelled key={key} label={`${label} (virgules)`}>
                  <input {...bindIn('notes', key)} />
                </Labelled>
              ))}
              <Labelled label="Famille (texte)">
                <input {...bind('family')} />
              </Labelled>
              <Labelled label="Concentration">
                <select {...bind('concentration', (v) => v || null)}>{choices(CONCENTRATIONS)}</select>
              </Labelled>
              <Labelled label="Année">
                <input {...bind('launchYear')} inputMode="numeric" />
              </Labelled>
              <Labelled label="Parfumeurs (virgules)" className="md:col-span-3">
                <input {...bind('perfumers')} />
              </Labelled>
            </div>
            <fieldset>
              <legend className="label mb-2">Familles pour les filtres</legend>
              <Checks
                options={FAMILY_KEYS.map((key) => ({ id: key, name: NAMES[key] }))}
                selected={form.familyKeys}
                onChange={(v) => set('familyKeys', v)}
              />
            </fieldset>
          </Section>

          <Section title="Référencement">
            {[
              ['title', 'Titre pour les moteurs de recherche', 200],
              ['description', 'Description pour les moteurs de recherche', 500],
            ].map(([key, label, max]) => (
              <Labelled key={key} label={label}>
                <input
                  className="control"
                  maxLength={max}
                  value={form.seo[key].fr}
                  onChange={(event) =>
                    set('seo', { ...form.seo, [key]: { ...form.seo[key], fr: event.target.value } })
                  }
                />
              </Labelled>
            ))}
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-charcoal"
                checked={form.seo.noindex}
                onChange={(event) => set('seo', { ...form.seo, noindex: event.target.checked })}
              />
              Ne pas référencer cette page
            </label>
          </Section>
        </div>
      </Page>
    </form>
  );
}

export function ProductEdit() {
  const { id: param } = useParams();
  const id = param === 'nouveau' ? null : param;
  const options = useData('/admin/options');
  const [initial, setInitial] = useState(null);
  const [error, setError] = useState('');

  // Loaded once per address: saving updates the form itself, so it is not replaced under the editor.
  useEffect(() => {
    if (!id) {
      setInitial((current) => current ?? { key: 'new', form: emptyProduct() });
      return;
    }
    setInitial((current) => (current?.key === 'new' || current?.key === id ? current : null));
    api
      .get(`/admin/products/${id}`)
      .then(({ data }) =>
        setInitial((current) =>
          current?.key === 'new' || current?.key === id ? current : { key: id, form: toForm(data) },
        ),
      )
      .catch((failed) => setError(errorText(failed)));
  }, [id]);

  // Keep the last lists while they reload, so the editor stays open.
  const [lists, setLists] = useState(null);
  useEffect(() => {
    if (options.data) setLists(options.data);
  }, [options.data]);

  if (!initial || !lists) return <Page title="Produit" error={error || options.error} />;
  return (
    <Editor key={initial.key} id={id} initial={initial.form} options={lists} reloadOptions={options.reload} />
  );
}
