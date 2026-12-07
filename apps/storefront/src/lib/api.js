import axios from 'axios';

// The browser calls /api on its own origin. The server calls the API directly.
const server = import.meta.env.SSR;
export const api = axios.create({
  baseURL: server ? `${process.env.BACKEND_URL || 'http://localhost:4000'}/api` : '/api',
  timeout: server ? 8000 : 15000,
  ...(server && process.env.SSR_SECRET && { headers: { 'x-ssr-secret': process.env.SSR_SECRET } }),
});

/** For route loaders: turns API failures into route errors with a meaningful HTTP status. */
export async function load(path, { request, params } = {}) {
  try {
    const { data } = await api.get(path, { params, signal: request?.signal });
    return data;
  } catch (error) {
    const status = error.response?.status === 404 ? 404 : 503;
    throw new Response(null, { status });
  }
}
