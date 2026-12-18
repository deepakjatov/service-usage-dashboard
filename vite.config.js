import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const clientRoot = fileURLToPath(new URL('./client', import.meta.url));

export default defineConfig({
  root: path.resolve(clientRoot),
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 4173,
    strictPort: true,
    allowedHosts: ['.onrender.com'],
    proxy: {
      '/api': 'http://127.0.0.1:4174'
    }
  }
});
