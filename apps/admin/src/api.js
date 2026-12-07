import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';

export const api = axios.create({ baseURL: '/api', timeout: 20_000 });

export const errorText = (error) => {
  const body = error.response?.data?.error;
  const details = body?.details?.map((d) => `${d.path} : ${d.message}`).join(' · ');
  return [body?.message ?? 'La requête a échoué.', details].filter(Boolean).join(' ');
};

/** Loads a URL and keeps the answer; `reload` fetches it again. */
export function useData(url, params) {
  const [state, setState] = useState({ key: '', data: null, error: '' });
  const [version, setVersion] = useState(0);
  const key = JSON.stringify([url, params ?? {}]);

  useEffect(() => {
    const controller = new AbortController();
    const [path, query] = JSON.parse(key);
    api
      .get(path, { params: query, signal: controller.signal })
      .then(({ data }) => setState({ key, data, error: '' }))
      .catch((error) => {
        if (!controller.signal.aborted) setState({ key, data: null, error: errorText(error) });
      });
    return () => controller.abort();
  }, [key, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  // Another record's data must never be shown under this one's address.
  const current = state.key === key ? state : { data: null, error: '' };
  return { data: current.data, error: current.error, reload };
}
