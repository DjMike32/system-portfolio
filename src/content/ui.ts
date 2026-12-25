import type { L10n } from './types'

export type SectionId = 'hero' | 'engine' | 'board' | 'market' | 'contact'
export const SECTION_IDS: readonly SectionId[] = ['hero', 'engine', 'board', 'market', 'contact']

/** Textos de interfaz compartidos entre secciones. */
export const ui = {
  skip: { es: 'Saltar al contenido', en: 'Skip to content' },
  sections: {
    hero: { es: 'Inicio', en: 'Start' },
    engine: { es: 'Proyectos', en: 'Projects' },
    board: { es: 'Experiencia', en: 'Experience' },
    market: { es: 'Habilidades', en: 'Skills' },
    contact: { es: 'Contacto', en: 'Contact' },
  } satisfies Record<SectionId, L10n>,
  downloadCv: { es: 'Descargar CV', en: 'Download CV' },
  writeMe: { es: 'Escribirme', en: 'Email me' },
  language: { es: 'Idioma', en: 'Language' },
  synthetic: { es: 'Demostración con datos sintéticos', en: 'Demo with synthetic data' },
} as const
