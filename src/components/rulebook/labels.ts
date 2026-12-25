import type { L10n, L10nList, ProjectStatus, SkillGroup, SkillLevel } from '../../content/types'

/** Textos propios de cv.html (no van en ui.ts). */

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
  seeAlso: { es: 'Ver también', en: 'See also' },
  live: { es: 'Ver en vivo', en: 'View live' },
  repo: { es: 'Código', en: 'Code' },
  stack: { es: 'Stack', en: 'Stack' },
  // cv.html
  print: { es: 'Imprimir / Guardar PDF', en: 'Print / Save as PDF' },
  back: { es: 'Volver al portafolio', en: 'Back to the portfolio' },
  cvTitle: { es: 'CV · Michael Chang · Ingeniero de software', en: 'CV · Michael Chang · Software engineer' },
  controls: { es: 'Opciones del CV', en: 'CV options' },
} as const
