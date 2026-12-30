import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

export const API_ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
export const REPO_ROOT = path.resolve(API_ROOT, '../..');

export function loadEnvFile() {
  const file = path.join(REPO_ROOT, '.env');
  if (existsSync(file)) process.loadEnvFile(file);
}

// Empty strings in .env mean "not set".
const optional = z.preprocess((v) => (v === '' ? undefined : v), z.string().optional());
const url = (fallback) => z.preprocess((v) => (v === '' ? undefined : v), z.url().default(fallback));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  MONGODB_URI: optional,
  FRONTEND_URL: url('http://localhost:5173'),
  ADMIN_URL: url('http://localhost:5174'),
  BACKEND_URL: url('http://localhost:4000'),
  JWT_SECRET: optional,
  SESSION_SECRET: optional,
  SSR_SECRET: optional,
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  GOOGLE_CALLBACK_URL: optional,
  GITHUB_CLIENT_ID: optional,
  GITHUB_CLIENT_SECRET: optional,
  GITHUB_CALLBACK_URL: optional,
  ADMIN_EMAILS: z
    .string()
    .default('')
    .transform((v) =>
      v
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean),
    ),
  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,
  UPLOADS_DIR: optional,
});

/** Validates the environment. Production refuses to start with missing or weak settings. */
export function readEnv(source = process.env) {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment: ${details}`);
  }
  const env = parsed.data;
  if (env.NODE_ENV === 'production') {
    const problems = [];
    if (!env.MONGODB_URI) problems.push('MONGODB_URI is required');
    for (const key of ['JWT_SECRET', 'SESSION_SECRET']) {
      if (!env[key] || env[key].length < 32) problems.push(`${key} must be at least 32 characters`);
    }
    for (const key of ['FRONTEND_URL', 'ADMIN_URL', 'BACKEND_URL']) {
      if (!source[key]) problems.push(`${key} is required`);
    }
    if (problems.length) throw new Error(`Invalid production environment: ${problems.join('; ')}`);
  }
  return env;
}
