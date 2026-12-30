import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The proxy sends /api to the backend, so the session cookie works in development
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:5000' } },
});
