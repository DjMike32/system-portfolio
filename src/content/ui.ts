import type { L10n } from './types'
import type { SectionId } from '../lib/stage'

/** Textos de interfaz. Las secciones agregan aquí sus claves (cada builder la suya). */
export const ui = {
  skip: { es: 'Saltar al contenido', en: 'Skip to content' },
  sections: {
    hero: { es: 'Inicio', en: 'Start' },
    engine: { es: 'El motor', en: 'The engine' },
    board: { es: 'Tablero del jugador', en: 'Player board' },
    market: { es: 'Mercado de recursos', en: 'Resource market' },
    rulebook: { es: 'Reglamento', en: 'Rulebook' },
    contact: { es: 'Contacto', en: 'Contact' },
  } satisfies Record<SectionId, L10n>,
  downloadCv: { es: 'Descargar CV', en: 'Download CV' },
  writeMe: { es: 'Escribirme', en: 'Email me' },
  language: { es: 'Idioma', en: 'Language' },
  synthetic: { es: 'Demostración con datos sintéticos', en: 'Demo with synthetic data' },
} as const
