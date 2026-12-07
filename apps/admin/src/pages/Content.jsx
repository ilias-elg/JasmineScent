import { slugify } from '@jasmina/shared';
import { Link, useNavigate } from 'react-router';
import { useData } from '../api.js';
import { Page } from '../ui.jsx';

export function Content() {
  const { data, error } = useData('/admin/content');
  const navigate = useNavigate();

  function create() {
    const slug = slugify(window.prompt('Titre de la nouvelle page') ?? '');
    if (slug) navigate(`/contenu/page:${slug}`);
  }

  return (
    <Page
      title="Contenu"
      error={error}
      actions={
        <button type="button" className="btn" onClick={create}>
          Nouvelle page
        </button>
      }
    >
      {data && (
        <div className="card overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Page</th>
                <th>En ligne</th>
                <th>Texte</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.key}>
                  <td>
                    <Link className="font-semibold underline" to={`/contenu/${item.key}`}>
                      {item.title}
                    </Link>
                  </td>
                  <td>{item.published ? 'Oui' : 'Non'}</td>
                  <td>{item.isSample ? 'Exemple à remplacer' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Page>
  );
}
