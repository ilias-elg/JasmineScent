import { User } from '../models/index.js';
import { isAdminEmail } from '../services/auth.js';
import { HttpError } from '../utils/errors.js';

export function createAuthGuards(env, sessions) {
  /** Sets req.user when the cookie is good; does nothing otherwise. */
  async function optionalUser(req, _res, next) {
    const id = sessions.read(req);
    req.user = id ? await User.findById(id) : null;
    next();
  }
  const requireUser = [
    optionalUser,
    (req, _res, next) => {
      if (!req.user) throw new HttpError(401, 'sign_in_required', 'Connectez-vous pour continuer');
      next();
    },
  ];
  const requireAdmin = [
    ...requireUser,
    (req, _res, next) => {
      // The list is checked on every request, so removing an address takes effect at once.
      // A password account never counts until Google or GitHub has proven the address.
      if (!req.user.emailVerified || !isAdminEmail(env, req.user.email))
        throw new HttpError(403, 'forbidden', 'Accès refusé');
      next();
    },
  ];
  return { optionalUser, requireUser, requireAdmin };
}

/** Refuses cookie-carrying writes sent from another site. */
export function sameOrigin(allowed) {
  return (req, _res, next) => {
    const origin = req.get('origin');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && !allowed.has(origin)) {
      throw new HttpError(403, 'cross_site', 'Requête refusée');
    }
    next();
  };
}
