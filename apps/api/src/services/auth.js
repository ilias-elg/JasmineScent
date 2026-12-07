// Sign-in with Google, then our own signed cookie. No passwords are ever stored.
import { randomBytes, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export const SESSION_COOKIE = 'js_session';
const STATE_COOKIE = 'js_oauth';
const WEEK = 7 * 24 * 60 * 60 * 1000;

export const cookieOptions = (env, extra) => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api',
  ...extra,
});

export function createSessions(env) {
  // Outside production a missing secret just means sessions end when the server restarts.
  const secret = env.JWT_SECRET || randomBytes(32).toString('hex');
  return {
    start(res, user) {
      const token = jwt.sign({ sub: String(user._id) }, secret, { expiresIn: '7d' });
      res.cookie(SESSION_COOKIE, token, cookieOptions(env, { maxAge: WEEK }));
    },
    end: (res) => res.clearCookie(SESSION_COOKIE, cookieOptions(env)),
    /** The signed-in user's id, or null. */
    read(req) {
      try {
        return jwt.verify(req.cookies[SESSION_COOKIE], secret, { algorithms: ['HS256'] }).sub;
      } catch {
        return null;
      }
    },
  };
}

const matches = (a, b) => {
  const [x, y] = [Buffer.from(String(a ?? '')), Buffer.from(String(b ?? ''))];
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
};

/**
 * Passport's `state` check, kept in a short-lived cookie instead of a server session. It ties the
 * return from Google to the browser that left, and remembers where that browser wants to go.
 */
export function createStateStore(env) {
  return {
    store(req, done) {
      const state = randomBytes(24).toString('base64url');
      const value = JSON.stringify({ state, ...req.returnTo });
      req.res.cookie(STATE_COOKIE, value, cookieOptions(env, { maxAge: 10 * 60 * 1000 }));
      done(null, state);
    },
    verify(req, state, done) {
      req.res.clearCookie(STATE_COOKIE, cookieOptions(env));
      done(null, matches(readState(req).state, state));
    },
  };
}

export function readState(req) {
  try {
    return JSON.parse(req.cookies[STATE_COOKIE]) ?? {};
  } catch {
    return {};
  }
}

export const isAdminEmail = (env, email) => env.ADMIN_EMAILS.includes(email);

/** Finds or creates the account for a Google profile whose email Google has verified. */
export async function userFromGoogle(env, profile) {
  const entry = profile.emails?.find((e) => e.verified === true || e.verified === 'true');
  if (!entry) return null;
  const email = entry.value.trim().toLowerCase();
  const user =
    (await User.findOne({ googleId: profile.id })) ?? (await User.findOne({ email })) ?? new User({ email });
  user.set({
    googleId: profile.id,
    email,
    // A name the customer changed in their account is kept.
    name: user.name || (profile.displayName ?? '').slice(0, 100),
    avatarUrl: profile.photos?.[0]?.value,
    role: isAdminEmail(env, email) ? 'admin' : 'customer',
    lastLoginAt: new Date(),
  });
  return user.save();
}
