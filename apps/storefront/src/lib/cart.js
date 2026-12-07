// The basket: ids and quantities only, kept in this browser. Prices always come from the server.
import { useSyncExternalStore } from 'react';

const KEY = 'jasmina-cart';
const MAX = 20;
const EMPTY = { items: [], open: false };
let state = EMPTY;
let loaded = false;
const listeners = new Set();

const same = (a, b) => a.productId === b.productId && a.variantId === b.variantId;
const valid = (item) =>
  typeof item?.productId === 'string' &&
  typeof item?.variantId === 'string' &&
  Number.isInteger(item.quantity) &&
  item.quantity > 0;

function read() {
  try {
    return (JSON.parse(localStorage.getItem(KEY)) ?? []).filter(valid);
  } catch {
    return [];
  }
}

function set(next) {
  state = { ...state, ...next };
  if (next.items) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state.items));
    } catch {
      // Storage can be full or blocked; the basket then lasts for this visit only.
    }
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  // Read after hydration, so the first browser render matches the server's empty basket.
  if (!loaded) {
    loaded = true;
    set({ items: read() });
    window.addEventListener('storage', (event) => event.key === KEY && set({ items: read() }));
  }
  return () => listeners.delete(listener);
}

export const cart = {
  add(item) {
    const found = state.items.find((i) => same(i, item));
    const items = found
      ? state.items.map((i) =>
          i === found ? { ...i, quantity: Math.min(i.quantity + item.quantity, MAX) } : i,
        )
      : [...state.items, item];
    set({ items, open: true });
  },
  setQuantity(item, quantity) {
    const next = Math.max(1, Math.min(quantity, MAX));
    set({ items: state.items.map((i) => (same(i, item) ? { ...i, quantity: next } : i)) });
  },
  remove(item) {
    set({ items: state.items.filter((i) => !same(i, item)) });
  },
  clear: () => set({ items: [] }),
  open: () => set({ open: true }),
  close: () => set({ open: false }),
};

export function useCart() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
  return { ...snapshot, count: snapshot.items.reduce((sum, i) => sum + i.quantity, 0) };
}
