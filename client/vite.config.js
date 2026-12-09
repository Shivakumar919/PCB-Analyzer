import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, requests to /api and /health are forwarded to the Express server.
// CHANGE: if your server runs on another port, update the target below.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/health': 'http://localhost:5000',
    },
  },
});
