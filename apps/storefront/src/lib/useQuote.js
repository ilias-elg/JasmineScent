// What the server says the basket costs. Asked again whenever the basket, city or code changes.
import { useEffect, useState } from 'react';
import { api } from './api.js';

export function useQuote(items, { lang, city, couponCode, enabled = true, version = 0 } = {}) {
  const [result, setResult] = useState({ key: null, quote: null, failed: false });
  const body = {
    items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
    ...(city && { city }),
    ...(couponCode && { couponCode }),
  };
  const key = enabled && items.length ? JSON.stringify([body, lang, version]) : null;

  useEffect(() => {
    if (!key) return undefined;
    const controller = new AbortController();
    const [payload, language] = JSON.parse(key);
    api
      .post('/cart/quote', payload, { params: { lang: language }, signal: controller.signal })
      .then(({ data }) => setResult({ key, quote: data, failed: false }))
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, quote: null, failed: true });
      });
    return () => controller.abort();
  }, [key]);

  // The previous answer stays on screen while the next one is on its way.
  return {
    quote: key ? result.quote : null,
    loading: Boolean(key) && result.key !== key,
    failed: Boolean(key) && result.key === key && result.failed,
  };
}
