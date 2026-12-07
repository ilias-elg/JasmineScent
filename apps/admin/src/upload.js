import { api } from './api.js';

/** Sends a picture to the image service, or to our own server when none is configured. */
export async function uploadImage(file) {
  const { data } = await api.post('/admin/uploads/sign');
  if (data.local) {
    const saved = await api.post('/admin/uploads/local', file, { headers: { 'Content-Type': file.type } });
    return saved.data;
  }
  const body = new FormData();
  Object.entries(data.fields).forEach(([key, value]) => body.append(key, value));
  body.append('file', file);
  const response = await fetch(data.url, { method: 'POST', body });
  if (!response.ok) throw new Error('upload failed');
  const result = await response.json();
  return { url: result.secure_url, width: result.width, height: result.height, publicId: result.public_id };
}
