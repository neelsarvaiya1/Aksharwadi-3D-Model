import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base works on GitHub Pages subpaths, custom domains, and local previews
  base: './',
  build: {
    target: 'es2022',
    outDir: 'dist',
  },
});
