// The listing's filters live in the address bar, so every view can be shared and goes back correctly.
export const LIST_KEYS = ['brand', 'gender', 'family', 'type'];
export const VALUE_KEYS = ['q', 'minPrice', 'maxPrice', 'available', 'sort', 'page'];

/** URLSearchParams -> API parameters. Repeated and comma-separated values mean the same thing. */
export function filtersFrom(search) {
  const filters = {};
  for (const key of LIST_KEYS) {
    const values = search
      .getAll(key)
      .flatMap((v) => v.split(','))
      .filter(Boolean);
    if (values.length) filters[key] = values.join(',');
  }
  for (const key of VALUE_KEYS) {
    const value = search.get(key)?.trim();
    if (value) filters[key] = value;
  }
  return filters;
}

export const toSearch = (filters) => {
  const search = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  return search.size ? `?${search.toString().replaceAll('%2C', ',')}` : '';
};
