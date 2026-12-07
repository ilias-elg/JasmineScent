// Fills the HTML template with a rendered page. Shared by the local server and the hosting adapter.
export async function renderPage({ template, render, url, origin }) {
  const result = await render(url, { origin });
  if (result.file) {
    const { status, type, body } = result.file;
    const cache = status === 200 ? 'public, max-age=0, s-maxage=3600' : 'no-store';
    return { status, headers: { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': cache }, body };
  }
  if (result.redirect) {
    return { status: result.status, headers: { Location: result.redirect }, body: '' };
  }
  const body = template
    .replace('<html lang="fr" dir="ltr">', () => `<html lang="${result.lang}" dir="${result.dir}">`)
    .replace('<!--app-head-->', () => result.head)
    .replace('<!--app-html-->', () => result.html)
    .replace('<!--app-data-->', () => result.dataScript);
  const cache =
    result.status === 200 ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' : 'no-store';
  return {
    status: result.status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache },
    body,
  };
}
