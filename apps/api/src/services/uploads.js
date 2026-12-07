// Pictures go straight to Cloudinary with a signature from here (the secret never leaves the server).
// Without Cloudinary keys, development keeps them on this machine's disk.
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { API_ROOT } from '../config/env.js';
import { HttpError } from '../utils/errors.js';

export const uploadsDir = (env) => env.UPLOADS_DIR ?? path.join(API_ROOT, 'uploads');

/** The real file type, read from its first bytes. */
function imageType(bytes) {
  const text = (from, to) => bytes.subarray(from, to).toString('latin1');
  if (text(0, 3) === 'ÿØÿ') return 'jpg';
  if (text(0, 4) === 'PNG') return 'png';
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return 'webp';
  if (text(4, 12) === 'ftypavif') return 'avif';
  return null;
}

export async function saveLocalImage(env, bytes) {
  // A hosted disk is wiped at every deploy: production needs Cloudinary.
  if (env.NODE_ENV === 'production') throw unavailable();
  const type = Buffer.isBuffer(bytes) && imageType(bytes);
  if (!type) throw new HttpError(400, 'not_an_image', 'Envoyez une image JPEG, PNG, WebP ou AVIF');
  const name = `${createHash('sha1').update(bytes).digest('hex')}.${type}`;
  await mkdir(uploadsDir(env), { recursive: true });
  await writeFile(path.join(uploadsDir(env), name), bytes);
  return { url: `/api/media/uploads/${name}` };
}

const unavailable = () =>
  new HttpError(503, 'uploads_unavailable', 'L’envoi d’images n’est pas encore configuré');

export function signUpload(env, now = Date.now()) {
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: secret } = env;
  if (!cloudName || !apiKey || !secret) {
    if (env.NODE_ENV === 'production') throw unavailable();
    return { local: true };
  }
  const params = { folder: 'jasmina-scent', timestamp: Math.floor(now / 1000) };
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return {
    url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    fields: {
      ...params,
      api_key: apiKey,
      signature: createHash('sha1')
        .update(toSign + secret)
        .digest('hex'),
    },
  };
}
