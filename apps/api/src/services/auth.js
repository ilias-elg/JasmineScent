// Sign-in with Google, GitHub or a password, then our own signed cookie.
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

/**
 * Finds or creates the account for someone a provider has vouched for. The email is the same person's
 * across providers, so Google, GitHub and a password all lead to one account.
 */
async function userFromProvider(env, idField, { id, email: raw, name, avatarUrl }) {
  const email = raw.trim().toLowerCase();
  const user =
    (await User.findOne({ [idField]: id })) ??
    (await User.findOne({ email }).select('+passwordHash')) ??
    new User({ email });
  // A password set before the address was proven could belong to someone else, so it is dropped.
  if (!user.emailVerified) user.passwordHash = undefined;
  user.set({
    [idField]: id,
    email,
    emailVerified: true,
    // A name the customer changed in their account is kept.
    name: user.name || (name ?? '').slice(0, 100),
    avatarUrl: user.avatarUrl || avatarUrl,
    role: isAdminEmail(env, email) ? 'admin' : 'customer',
    lastLoginAt: new Date(),
  });
  return user.save();
}

/** A Google profile whose email Google has verified. */
export async function userFromGoogle(env, profile) {
  const entry = profile.emails?.find((e) => e.verified === true || e.verified === 'true');
  if (!entry) return null;
  return userFromProvider(env, 'googleId', {
    id: profile.id,
    email: entry.value,
    name: profile.displayName,
    avatarUrl: profile.photos?.[0]?.value,
  });
}

/** A GitHub profile: only a verified email counts, preferring the primary one. */
export async function userFromGithub(env, profile) {
  const verified = (profile.emails ?? []).filter((e) => e.verified === true || e.verified === 'true');
  const entry = verified.find((e) => e.primary) ?? verified[0];
  if (!entry) return null;
  return userFromProvider(env, 'githubId', {
    id: String(profile.id),
    email: entry.value,
    name: profile.displayName || profile.username,
    avatarUrl: profile.photos?.[0]?.value,
  });
}
