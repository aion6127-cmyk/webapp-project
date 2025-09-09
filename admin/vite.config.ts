import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  envPrefix: ['VITE_', 'MAPBOX_'],
  resolve: {
    alias: {
      '@': '/src',
      '@app':'/src/app','@pages':'/src/pages','@map':'/src/map','@styles':'/src/styles','@lib':'/src/lib'
    }
  },
  optimizeDeps: {
    exclude: ['mapbox-gl'], // v2 так надёжнее из‑за воркеров
  },
  server: { 
    port: 3000,
    hmr: { overlay: false } 
  },
});
