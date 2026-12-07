// Short shared caching: an edit in the admin shows up within minutes.
export function publicCache(_req, res, next) {
  res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  next();
}
