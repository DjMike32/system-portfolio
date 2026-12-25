import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// Dos páginas: el portafolio (index.html, con la mesa 3D) y el CV imprimible
// (cv.html, sin WebGL). three/R3F quedan aparte por el import() de Hero: sin manualChunks,
// que arrastraba React a ese chunk y obligaba a descargarlo en todas las páginas.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        cv: resolve(import.meta.dirname, 'cv.html'),
        notfound: resolve(import.meta.dirname, '404.html'),
      },
    },
  },
})
