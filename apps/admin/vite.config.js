import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The browser only ever calls /api on the admin's own address, so the session cookie stays first-party.
const proxy = { '/api': { target: process.env.BACKEND_URL || 'http://localhost:4000', xfwd: true } };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5174, strictPort: true, proxy },
  preview: { port: 5174, proxy },
});
