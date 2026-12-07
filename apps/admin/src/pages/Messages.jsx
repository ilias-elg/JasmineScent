import { useState } from 'react';
import { api, errorText, useData } from '../api.js';
import { formatDate, Page, Pager, useListQuery } from '../ui.jsx';

export function Messages() {
  const [query] = useListQuery();
  const { data, error, reload } = useData('/admin/messages', query);

  const [failure, setFailure] = useState('');

  const toggle = async (message) => {
    setFailure('');
    try {
      await api.patch(`/admin/messages/${message.id}`, { handled: !message.handled });
      reload();
    } catch (failed) {
      setFailure(errorText(failed));
    }
  };

  return (
    <Page title="Messages" error={failure || error}>
      {data && (
        <div className="space-y-4">
          {!data.items.length && <p>Aucun message pour le moment.</p>}
          {data.items.map((message) => (
            <article key={message.id} className={`card ${message.handled ? 'opacity-60' : ''}`}>
              <p className="font-semibold">
                {message.name} ·{' '}
                <a className="underline" href={`mailto:${message.email}`}>
                  {message.email}
                </a>
                {message.phone && ` · ${message.phone}`}
              </p>
              <p className="text-sm">{formatDate(message.createdAt)}</p>
              <p className="my-3 whitespace-pre-line">{message.message}</p>
              <button type="button" className="btn btn-outline" onClick={() => toggle(message)}>
                {message.handled ? 'Rouvrir' : 'Marquer comme traité'}
              </button>
            </article>
          ))}
          <Pager page={data.page} pages={data.pages} query={query} />
          <section className="card">
            <h2 className="text-2xl">Abonnés à la lettre ({data.subscribers.length})</h2>
            <textarea
              readOnly
              className="control mt-3"
              rows={4}
              aria-label="Adresses des abonnés"
              value={data.subscribers.join('\n')}
            />
          </section>
        </div>
      )}
    </Page>
  );
}
