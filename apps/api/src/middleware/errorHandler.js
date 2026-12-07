import { ZodError } from 'zod';
import { HttpError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export function notFound(req, _res, next) {
  next(new HttpError(404, 'not_found', `Route introuvable : ${req.method} ${req.path}`));
}

function toHttpError(error) {
  if (error instanceof HttpError) return error;
  if (error instanceof ZodError) {
    const details = error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    return new HttpError(400, 'validation_error', 'Données invalides', details);
  }
  if (error.name === 'ValidationError') {
    const details = Object.values(error.errors).map((e) => ({ path: e.path, message: e.message }));
    return new HttpError(400, 'validation_error', 'Données invalides', details);
  }
  if (error.name === 'CastError') return new HttpError(400, 'invalid_value', 'Valeur invalide');
  if (error.code === 11000) return new HttpError(409, 'duplicate', 'Cette valeur existe déjà');
  // Errors raised by Express body parsing carry a safe 4xx status.
  if (error.status >= 400 && error.status < 500) {
    return new HttpError(error.status, 'bad_request', 'Requête invalide');
  }
  return null;
}

// Express needs the four-argument signature to treat this as an error handler.
export function errorHandler(error, req, res, _next) {
  const known = toHttpError(error);
  if (!known) logger.error(`${req.method} ${req.path} failed`, error);
  const status = known?.status ?? 500;
  res.status(status).json({
    error: {
      code: known?.code ?? 'internal_error',
      message: known?.message ?? 'Une erreur est survenue',
      ...(known?.details && { details: known.details }),
    },
  });
}
