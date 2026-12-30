// Password hashing with scrypt from node:crypto, so no extra package is needed.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const KEY_LENGTH = 64;
const COST = { N: 16384, r: 8, p: 1 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, KEY_LENGTH, COST);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

// Checked against when the email is unknown, so the answer takes as long either way.
const DECOY = hashPassword('decoy-password-for-timing');

export async function verifyPassword(password, stored) {
  const [scheme, salt, key] = (stored || (await DECOY)).split('$');
  if (scheme !== 'scrypt') return false;
  const expected = Buffer.from(key, 'base64');
  const actual = await derive(password, Buffer.from(salt, 'base64'), expected.length, COST);
  return Boolean(stored) && timingSafeEqual(actual, expected);
}
