import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { createStateStore, readState, userFromGoogle } from '../services/auth.js';
import { HttpError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export const toUser = (user) =>
  user && {
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl ?? null,
    role: user.role,
    phone: user.phone ?? '',
    city: user.city ?? '',
    address: user.address ?? '',
  };

/** Only our own pages, so a link cannot use sign-in to send someone elsewhere. */
const safePath = (value, fallback) =>
  typeof value === 'string' && /^\/(?![/\\])[\w\-./?=&%]*$/.test(value) ? value : fallback;

export function createAuthHandlers(env, sessions) {
  const enabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  const site = (app) => (app === 'admin' ? env.ADMIN_URL : env.FRONTEND_URL).replace(/\/$/, '');
  // The cookie must be set on the site the person came from, so each has its own return address.
  const callbackURL = (app) =>
    app !== 'admin' && env.GOOGLE_CALLBACK_URL
      ? env.GOOGLE_CALLBACK_URL
      : `${site(app)}/api/auth/google/callback`;

  const auth = new passport.Passport();
  if (enabled) {
    auth.use(
      new GoogleStrategy(
        {
          clientID: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
          callbackURL: callbackURL('store'),
          scope: ['profile', 'email'],
          store: createStateStore(env),
        },
        (_accessToken, _refreshToken, profile, done) => {
          userFromGoogle(env, profile).then((user) => done(null, user ?? false), done);
        },
      ),
    );
  }

  const available = () => {
    if (!enabled) throw new HttpError(503, 'auth_unavailable', 'La connexion Google n’est pas configurée');
  };

  return {
    providers: (_req, res) => res.json({ google: enabled }),

    start(req, res, next) {
      available();
      const app = req.query.app === 'admin' ? 'admin' : 'store';
      req.returnTo = { app, next: safePath(req.query.next, app === 'admin' ? '/' : '/fr/compte') };
      auth.authenticate('google', { session: false, callbackURL: callbackURL(app) })(req, res, next);
    },

    callback(req, res, next) {
      available();
      const { app = 'store', next: path } = readState(req);
      const back = (suffix) => res.redirect(`${site(app)}${suffix}`);
      const options = { session: false, callbackURL: callbackURL(app) };
      auth.authenticate('google', options, (error, user) => {
        if (error) logger.error('Google sign-in failed', error);
        if (error || !user) return back(app === 'admin' ? '/?connexion=echec' : '/fr/compte?connexion=echec');
        sessions.start(res, user);
        return back(safePath(path, '/'));
      })(req, res, next);
    },

    me: (req, res) => res.set('Cache-Control', 'no-store').json({ user: toUser(req.user) }),

    logout(_req, res) {
      sessions.end(res);
      res.json({ ok: true });
    },
  };
}
