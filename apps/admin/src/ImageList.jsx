import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { errorText } from './api.js';
import { uploadImage } from './upload.js';

const ICON =
  'inline-flex size-10 cursor-pointer items-center justify-center border border-charcoal/30 disabled:opacity-30';

/** Pictures in display order: upload, or paste an address. */
export function ImageList({ images, onChange }) {
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState('');

  const add = (image) => onChange((list) => [...list, { alt: { fr: '', ar: '', en: '' }, ...image }]);
  const move = (from, to) => {
    const next = [...images];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(() => next);
  };

  const addUrl = () => {
    if (!url.trim()) return;
    add({ url: url.trim() });
    setUrl('');
  };

  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setMessage('Envoi de l’image…');
    try {
      add(await uploadImage(file));
      setMessage('');
    } catch (error) {
      setMessage(errorText(error));
    }
  }

  return (
    <div className="space-y-3">
      {images.map((image, i) => (
        <div
          key={`${image.url}#${images.slice(0, i).filter((o) => o.url === image.url).length}`}
          className="flex flex-wrap items-center gap-3"
        >
          <img src={image.url} alt="" className="size-20 border border-charcoal/20 object-cover" />
          <input
            className="control min-w-40 flex-1"
            aria-label={`Description de l’image ${i + 1}`}
            placeholder="Description de l’image"
            value={image.alt?.fr ?? ''}
            onChange={(event) =>
              onChange((list) =>
                list.map((item, n) =>
                  n === i ? { ...item, alt: { ...item.alt, fr: event.target.value } } : item,
                ),
              )
            }
          />
          <button
            type="button"
            className={ICON}
            aria-label="Monter"
            disabled={i === 0}
            onClick={() => move(i, i - 1)}
          >
            <ArrowUp size={18} />
          </button>
          <button
            type="button"
            className={ICON}
            aria-label="Descendre"
            disabled={i === images.length - 1}
            onClick={() => move(i, i + 1)}
          >
            <ArrowDown size={18} />
          </button>
          <button
            type="button"
            className={ICON}
            aria-label="Retirer l’image"
            onClick={() => onChange((list) => list.filter((_, n) => n !== i))}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <label className="btn btn-outline">
          Envoyer une image
          <input type="file" accept="image/*" className="sr-only" onChange={upload} />
        </label>
        <input
          className="control min-w-48 flex-1"
          aria-label="Adresse d’une image"
          placeholder="ou coller une adresse https://…"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={(event) => {
            // Enter adds the picture instead of saving the whole product.
            if (event.key !== 'Enter') return;
            event.preventDefault();
            addUrl();
          }}
        />
        <button type="button" className="btn btn-outline" disabled={!url.trim()} onClick={addUrl}>
          Ajouter
        </button>
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
