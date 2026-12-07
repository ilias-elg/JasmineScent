// Small form pieces shared by the settings and content editors.
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { errorText } from './api.js';
import { Labelled } from './ui.jsx';

export const ICON =
  'inline-flex size-10 shrink-0 cursor-pointer items-center justify-center border border-charcoal/30 disabled:opacity-30';

/** A copy of `object` with the value at "a.b.0.c" replaced. */
export function setIn(object, path, value) {
  const [key, ...rest] = Array.isArray(path) ? path : path.split('.');
  const copy = Array.isArray(object) ? [...object] : { ...object };
  copy[key] = rest.length ? setIn(copy[key] ?? {}, rest, value) : value;
  return copy;
}
export const getIn = (object, path) => path.split('.').reduce((value, key) => value?.[key], object);

/**
 * A form held in state. `text(path)` and `localized(path)` give the props of an input; localized
 * values are edited in the language picked at the top of the page.
 */
export function useForm(initial) {
  const [form, setForm] = useState(initial);
  const [lang, setLang] = useState('fr');
  const set = (path, value) => setForm((f) => setIn(f, path, value));
  const text = (path) => ({
    className: 'control',
    value: getIn(form, path) ?? '',
    onChange: (event) => set(path, event.target.value),
  });
  const localized = (path) => ({
    ...text(`${path}.${lang}`),
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    lang,
  });
  const check = (path) => ({
    type: 'checkbox',
    className: 'size-5 accent-charcoal',
    checked: Boolean(getIn(form, path)),
    onChange: (event) => set(path, event.target.checked),
  });
  return { form, setForm, set, text, localized, check, lang, setLang };
}

export const LanguagePicker = ({ lang, setLang }) => (
  <select
    className="control w-auto"
    aria-label="Langue des textes"
    value={lang}
    onChange={(event) => setLang(event.target.value)}
  >
    <option value="fr">Textes en français</option>
    <option value="ar">Textes en arabe</option>
    <option value="en">Textes en anglais</option>
  </select>
);

export const Section = ({ title, children }) => (
  <section className="card space-y-4">
    <h2 className="text-2xl">{title}</h2>
    {children}
  </section>
);

export const Check = ({ label, ...props }) => (
  <label className="flex items-center gap-2 font-semibold">
    <input {...props} />
    {label}
  </label>
);

export const Field = ({ label, children, className }) => (
  <Labelled label={label} className={className}>
    {children}
  </Labelled>
);

/** An ordered list the owner can extend, reorder and shorten. */
export function Rows({ items, onChange, blank, addLabel, children }) {
  const move = (from, to) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="flex flex-wrap items-start gap-2 border-t border-charcoal/20 pt-3">
          <div className="grid min-w-60 flex-1 gap-2">{children(item, i)}</div>
          <button
            type="button"
            className={ICON}
            aria-label="Monter"
            disabled={i === 0}
            onClick={() => move(i, i - 1)}
          >
            <ArrowUp size={18} />
          </button>
          <button
            type="button"
            className={ICON}
            aria-label="Descendre"
            disabled={i === items.length - 1}
            onClick={() => move(i, i + 1)}
          >
            <ArrowDown size={18} />
          </button>
          {blank !== undefined && (
            <button
              type="button"
              className={ICON}
              aria-label="Retirer"
              onClick={() => onChange(items.filter((_, n) => n !== i))}
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
      ))}
      {addLabel && (
        <button type="button" className="btn btn-outline" onClick={() => onChange([...items, blank])}>
          {addLabel}
        </button>
      )}
    </div>
  );
}

/** Save button state: busy, saved or the server's complaint. */
export function useSave() {
  const [status, setStatus] = useState({ busy: false, error: '', saved: false });
  async function run(action) {
    setStatus({ busy: true, error: '', saved: false });
    try {
      await action();
      setStatus({ busy: false, error: '', saved: true });
    } catch (error) {
      const message =
        error instanceof RangeError ? 'Un montant n’est pas un nombre valide.' : errorText(error);
      setStatus({ busy: false, error: message, saved: false });
    }
  }
  return [status, run];
}

export const Saved = ({ saved }) => (
  <p role="status" className="mb-3 font-semibold text-emerald-800">
    {saved ? 'Enregistré.' : ''}
  </p>
);
