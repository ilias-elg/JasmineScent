import axios from 'axios';

// The browser calls /api on its own origin. The server calls the API directly.
const server = import.meta.env.SSR;
export const api = axios.create({
  baseURL: server ? `${process.env.BACKEND_URL || 'http://localhost:4000'}/api` : '/api',
  timeout: server ? 8000 : 15000,
  ...(server && process.env.SSR_SECRET && { headers: { 'x-ssr-secret': process.env.SSR_SECRET } }),
});

// A hosted preview without an API supplies its own answers (see hosting/handler.js).
api.interceptors.request.use((config) => {
  if (server && globalThis.__API_ADAPTER__) config.adapter = globalThis.__API_ADAPTER__;
  return config;
});

/** For route loaders: turns API failures into route errors with a meaningful HTTP status. */
export async function load(path, { request, params } = {}) {
  try {
    const { data } = await api.get(path, { params, signal: request?.signal });
    return data;
  } catch (error) {
    // A bad value typed into the address is a page that does not exist, not an outage.
    const status = [400, 404].includes(error.response?.status) ? 404 : 503;
    throw new Response(null, { status });
  }
}
