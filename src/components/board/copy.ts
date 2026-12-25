import type { L10n, SkillGroup, SkillLevel } from '../../content/types'

export const boardCopy = {
  now: { es: 'hoy', en: 'today' },
  stack: { es: 'Tecnologías', en: 'Stack' },
  languages: { es: 'Idiomas', en: 'Languages' },
} satisfies Record<string, L10n>

export const marketCopy = {
  lead: {
    es: 'Por nivel y área. Elige una y verás en qué proyectos la uso.',
    en: 'By level and area. Pick one to see which projects use it.',
  },
  usedIn: { es: 'Se usa en', en: 'Used in' },
  atWork: { es: 'Se usa en el trabajo', en: 'Used at work' },
  idle: {
    es: 'Elige una habilidad para ver dónde se usa.',
    en: 'Pick a skill to see where it is used.',
  },
} satisfies Record<string, L10n>

export const LEVEL_LABEL: Record<SkillLevel, L10n> = {
  primary: { es: 'Principal', en: 'Primary' },
  solid: { es: 'Sólido', en: 'Solid' },
  practicing: { es: 'En práctica', en: 'Practicing' },
  learning: { es: 'Aprendiendo', en: 'Learning' },
}

export const GROUP_LABEL: Record<SkillGroup, L10n> = {
  languages: { es: 'Lenguajes', en: 'Languages' },
  frontend: { es: 'Frontend', en: 'Frontend' },
  backend: { es: 'Backend', en: 'Backend' },
  data: { es: 'Datos', en: 'Data' },
  devops: { es: 'DevOps', en: 'DevOps' },
  practices: { es: 'Prácticas', en: 'Practices' },
}
