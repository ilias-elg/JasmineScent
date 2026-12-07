import { rateLimit } from 'express-rate-limit';

const limiter = (limit, windowMinutes) =>
  rateLimit({
    windowMs: windowMinutes * 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Trop de requêtes, réessayez plus tard' } },
  });

export const apiLimiter = () => limiter(600, 15);
/** For sign-in, checkout and public forms. */
export const strictLimiter = () => limiter(30, 15);
