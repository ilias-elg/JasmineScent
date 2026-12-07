import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { filtersFrom } from '../../lib/catalog.js';
import { Button } from '../ui/Button.jsx';

function Group({ legend, name, options, selected }) {
  if (!options.length) return null;
  const chosen = selected?.split(',') ?? [];
  return (
    <fieldset className="border-t border-charcoal/30 py-5">
      <legend className="label float-start mb-3 w-full text-gold-ink">{legend}</legend>
      <ul className="clear-both space-y-1">
        {options.map((option) => (
          <li key={option.value}>
            <label className="flex min-h-9 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                name={name}
                value={option.value}
                defaultChecked={chosen.includes(option.value)}
                className="size-4 accent-charcoal"
              />
              <span className="grow font-display text-xl">{option.label}</span>
              <span className="text-sm text-smoke">{option.count}</span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

/** Side panel of filters. Nothing changes until "apply" is pressed. */
export function FilterDrawer({ open, onClose, facets, filters, hide = [], onApply }) {
  const { t } = useTranslation();
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const labelled = (rows, namespace) => rows.map((r) => ({ ...r, label: t(`${namespace}.${r.value}`) }));
  const groups = [
    ['gender', labelled(facets.gender, 'genders')],
    ['family', labelled(facets.family, 'families')],
    ['type', labelled(facets.type, 'types')],
    ['brand', facets.brand],
  ].filter(([name]) => !hide.includes(name));

  function submit(event) {
    event.preventDefault();
    const next = filtersFrom(new URLSearchParams(new FormData(event.currentTarget)));
    onApply({ ...next, q: filters.q, sort: filters.sort });
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // A click on the backdrop lands on the dialog itself.
      onClick={(event) => event.target === ref.current && onClose()}
      aria-label={t('filters')}
      className="my-0 ms-auto me-0 h-dvh max-h-none w-full max-w-md bg-ivory p-0 text-charcoal backdrop:bg-charcoal/50"
    >
      {open && (
        <form onSubmit={submit} className="flex h-full flex-col">
          <div className="flex items-center justify-between px-6 py-4">
            <h2 className="text-4xl italic">{t('filters')}</h2>
            <button type="button" onClick={onClose} aria-label={t('close')} className="-me-2 p-2">
              <X strokeWidth={1} />
            </button>
          </div>
          <div className="grow overflow-y-auto px-6">
            <label className="flex cursor-pointer items-center gap-3 border-t border-charcoal/30 py-5">
              <input
                type="checkbox"
                name="available"
                value="true"
                defaultChecked={filters.available === 'true'}
                className="size-4 accent-charcoal"
              />
              <span className="grow font-display text-xl">{t('inStockOnly')}</span>
              <span className="text-sm text-smoke">{facets.available}</span>
            </label>
            <fieldset className="border-t border-charcoal/30 py-5">
              <legend className="label float-start mb-3 w-full text-gold-ink">{t('priceDH')}</legend>
              <div className="clear-both grid grid-cols-2 gap-5">
                {[
                  ['minPrice', 'min', facets.price.minCents],
                  ['maxPrice', 'max', facets.price.maxCents],
                ].map(([name, label, cents]) => (
                  <label key={name} className="text-sm text-smoke">
                    {t(label)}
                    <input
                      type="number"
                      name={name}
                      min="0"
                      inputMode="numeric"
                      defaultValue={filters[name]}
                      placeholder={String(Math.round(cents / 100))}
                      className="w-full border-b border-charcoal/30 bg-transparent py-2 text-base text-charcoal"
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            {groups.map(([name, options]) => (
              <Group
                key={name}
                legend={t(`filterBy.${name}`)}
                name={name}
                options={options}
                selected={filters[name]}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-charcoal/30 p-4">
            <Button
              variant="outline"
              className="px-3"
              onClick={() => onApply({ q: filters.q, sort: filters.sort })}
            >
              {t('clearFilters')}
            </Button>
            <Button type="submit" className="px-3">
              {t('apply')}
            </Button>
          </div>
        </form>
      )}
    </dialog>
  );
}
