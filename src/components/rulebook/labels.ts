import type { L10n, L10nList, ProjectStatus, SkillGroup, SkillLevel } from '../../content/types'

/** Textos propios del reglamento y de cv.html (no van en ui.ts). */

export const GROUP_LABEL: Record<SkillGroup, L10n> = {
  languages: { es: 'Lenguajes', en: 'Languages' },
  frontend: { es: 'Frontend', en: 'Frontend' },
  backend: { es: 'Backend', en: 'Backend' },
  data: { es: 'Datos', en: 'Data' },
  devops: { es: 'DevOps', en: 'DevOps' },
  practices: { es: 'Prácticas', en: 'Practices' },
}

export const LEVEL_LABEL: Record<SkillLevel, L10n> = {
  primary: { es: 'Principal', en: 'Primary' },
  solid: { es: 'Sólido', en: 'Solid' },
  practicing: { es: 'En práctica', en: 'Practicing' },
  learning: { es: 'Aprendiendo', en: 'Learning' },
}

export const STATUS_LABEL: Record<ProjectStatus, L10n> = {
  live: { es: 'En producción', en: 'In production' },
  active: { es: 'En desarrollo', en: 'In development' },
  private: { es: 'Privado', en: 'Private' },
  archived: { es: 'En pausa', en: 'Paused' },
}

export const COMPETENCIES: L10nList = {
  es: ['Adaptabilidad', 'Trabajo en equipo', 'Resolución de problemas', 'Comunicación efectiva'],
  en: ['Adaptability', 'Teamwork', 'Problem solving', 'Effective communication'],
}

export const RB = {
  title: { es: 'Reglamento', en: 'Rulebook' },
  edition: { es: 'Edición 2026 · El CV completo, caso por caso', en: '2026 edition · The full CV, case by case' },
  index: { es: 'Índice de casos', en: 'Case index' },
  progress: { es: 'Caso actual', en: 'Current case' },
  of: { es: 'de', en: 'of' },
  pdfEs: { es: 'PDF en español', en: 'PDF in Spanish' },
  pdfEn: { es: 'PDF en inglés', en: 'PDF in English' },
  printable: { es: 'Versión imprimible', en: 'Printable version' },
  seeAlso: { es: 'Ver también', en: 'See also' },
  seeCase: { es: 'Ir al caso', en: 'Go to case' },
  seeCard: { es: 'Ver la carta', en: 'See the card' },
  live: { es: 'Ver en vivo', en: 'View live' },
  repo: { es: 'Código', en: 'Code' },
  stack: { es: 'Stack', en: 'Stack' },
  noProjects: {
    es: 'Los proyectos seleccionados se están imprimiendo. Mientras tanto, todas las cartas están en El motor.',
    en: 'Selected projects are still at the printer. Meanwhile, every card is on the engine.',
  },
  // cv.html
  print: { es: 'Imprimir / Guardar PDF', en: 'Print / Save as PDF' },
  back: { es: 'Volver al portafolio', en: 'Back to the portfolio' },
  cvTitle: { es: 'CV · Michael Chang · Ingeniero de software', en: 'CV · Michael Chang · Software engineer' },
  controls: { es: 'Opciones del CV', en: 'CV options' },
} as const
