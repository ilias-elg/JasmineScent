import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The workspace package ships plain ESM source; bundle it into the server build.
  ssr: { noExternal: ['@jasmina/shared'] },
});
