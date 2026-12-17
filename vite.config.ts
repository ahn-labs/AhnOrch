import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base works for both local preview and https://<user>.github.io/AhnOrch/
  base: './',
});
