import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// Dos páginas: el portafolio (index.html, con la mesa 3D) y el CV imprimible
// (cv.html, sin WebGL). three/R3F/drei van en su propio chunk, cargado tarde.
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
      output: {
        manualChunks(id) {
          if (/node_modules\/(three|@react-three|postprocessing|maath|three-stdlib|troika)/.test(id)) return 'three'
          if (/node_modules\/(gsap|@gsap|lenis)/.test(id)) return 'motion'
        },
      },
    },
  },
})
