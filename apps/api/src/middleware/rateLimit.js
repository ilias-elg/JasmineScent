import { timingSafeEqual } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';

const limiter = (limit, windowMinutes, options) =>
  rateLimit({
    ...options,
    windowMs: windowMinutes * 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Trop de requêtes, réessayez plus tard' } },
  });

function sameSecret(given, secret) {
  const a = Buffer.from(String(given ?? ''));
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Page rendering reaches the API from one address on behalf of every visitor, so it can be exempted. */
export const apiLimiter = (ssrSecret) =>
  limiter(600, 15, {
    skip: (req) =>
      Boolean(ssrSecret) && req.method === 'GET' && sameSecret(req.get('x-ssr-secret'), ssrSecret),
  });
/** For sign-in, checkout and public forms. */
export const strictLimiter = () => limiter(30, 15);
