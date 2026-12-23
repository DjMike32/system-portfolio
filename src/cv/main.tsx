import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/hepta-slab'
import '@fontsource-variable/atkinson-hyperlegible-next'
import '@fontsource/atkinson-hyperlegible-mono/400.css'
import '../styles/global.css'
import { I18nProvider } from '../lib/i18n'
import { CvPage } from './CvPage'

const root = document.getElementById('cv-root')
if (!root) throw new Error('Falta #cv-root en cv.html')

createRoot(root).render(
  <StrictMode>
    <I18nProvider>
      <CvPage />
    </I18nProvider>
  </StrictMode>,
)
