// Strips MongoDB operator keys ($gt, a.b) from request bodies so input cannot become a query.
// Query strings need no pass: Express 5's default parser never builds nested objects.
function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !key.startsWith('$') && !key.includes('.'))
      .map(([key, child]) => [key, clean(child)]),
  );
}

export function sanitizeBody(req, _res, next) {
  if (req.body && typeof req.body === 'object') req.body = clean(req.body);
  next();
}
