import { loginSchema, registerSchema } from '@jasmina/shared';
import passport from 'passport';
import { Strategy as GithubStrategy } from 'passport-github2';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { User } from '../models/index.js';
import { createStateStore, readState, userFromGithub, userFromGoogle } from '../services/auth.js';
import { hashPassword, verifyPassword } from '../services/passwords.js';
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
  const google = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  const github = Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
  const enabled = { google, github };
  const site = (app) => (app === 'admin' ? env.ADMIN_URL : env.FRONTEND_URL).replace(/\/$/, '');
  // The cookie must be set on the site the person came from, so each has its own return address.
  const callbackURL = (provider, app) =>
    provider === 'github' || app !== 'admin'
      ? env[`${provider.toUpperCase()}_CALLBACK_URL`] || `${site('store')}/api/auth/${provider}/callback`
      : `${site(app)}/api/auth/${provider}/callback`;

  const auth = new passport.Passport();
  const store = createStateStore(env);
  if (google) {
    auth.use(
      new GoogleStrategy(
        {
          clientID: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
          callbackURL: callbackURL('google', 'store'),
          scope: ['profile', 'email'],
          store,
        },
        (_accessToken, _refreshToken, profile, done) => {
          userFromGoogle(env, profile).then((user) => done(null, user ?? false), done);
        },
      ),
    );
  }
  if (github) {
    auth.use(
      new GithubStrategy(
        {
          clientID: env.GITHUB_CLIENT_ID,
          clientSecret: env.GITHUB_CLIENT_SECRET,
          callbackURL: callbackURL('github', 'store'),
          scope: ['user:email'],
          store,
        },
        (_accessToken, _refreshToken, profile, done) => {
          userFromGithub(env, profile).then((user) => done(null, user ?? false), done);
        },
      ),
    );
  }

  const available = (provider) => {
    if (!enabled[provider])
      throw new HttpError(503, 'auth_unavailable', 'Cette connexion n’est pas configurée');
  };

  const oauth = (provider) => ({
    start(req, res, next) {
      available(provider);
      // GitHub allows one return address per app, so it only serves the shop.
      const app = req.query.app === 'admin' && provider === 'google' ? 'admin' : 'store';
      req.returnTo = { app, next: safePath(req.query.next, app === 'admin' ? '/' : '/fr/compte') };
      auth.authenticate(provider, { session: false, callbackURL: callbackURL(provider, app) })(
        req,
        res,
        next,
      );
    },
    callback(req, res, next) {
      available(provider);
      const { app = 'store', next: path } = readState(req);
      const back = (suffix) => res.redirect(`${site(app)}${suffix}`);
      const options = { session: false, callbackURL: callbackURL(provider, app) };
      auth.authenticate(provider, options, (error, user) => {
        if (error) logger.error(`${provider} sign-in failed`, error);
        if (error || !user) return back(app === 'admin' ? '/?connexion=echec' : '/fr/compte?connexion=echec');
        sessions.start(res, user);
        return back(safePath(path, '/'));
      })(req, res, next);
    },
  });

  return {
    providers: (_req, res) => res.json({ google, github, password: true }),
    google: oauth('google'),
    github: oauth('github'),

    async register(req, res) {
      const { name, email, password } = registerSchema.parse(req.body);
      if (await User.exists({ email })) {
        throw new HttpError(409, 'email_taken', 'Un compte existe déjà avec cet e-mail');
      }
      // The role stays "customer": an address nobody has proven is never an administrator.
      const user = await User.create({
        name,
        email,
        passwordHash: await hashPassword(password),
        lastLoginAt: new Date(),
      });
      sessions.start(res, user);
      res.status(201).json({ user: toUser(user) });
    },

    async login(req, res) {
      const { email, password } = loginSchema.parse(req.body);
      const user = await User.findOne({ email }).select('+passwordHash');
      if (!(await verifyPassword(password, user?.passwordHash))) {
        throw new HttpError(401, 'bad_credentials', 'E-mail ou mot de passe incorrect');
      }
      user.lastLoginAt = new Date();
      await user.save();
      sessions.start(res, user);
      res.json({ user: toUser(user) });
    },

    me: (req, res) => res.set('Cache-Control', 'no-store').json({ user: toUser(req.user) }),

    logout(_req, res) {
      sessions.end(res);
      res.json({ ok: true });
    },
  };
}
