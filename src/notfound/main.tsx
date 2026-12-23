import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/hepta-slab'
import '@fontsource-variable/atkinson-hyperlegible-next'
import '../styles/global.css'
import NotFound from './NotFound'

const root = document.getElementById('nf-root')
if (!root) throw new Error('Falta #nf-root en 404.html')
createRoot(root).render(
  <StrictMode>
    <NotFound />
  </StrictMode>,
)
