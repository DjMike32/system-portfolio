import type { L10n, SkillGroup, SkillLevel } from '../../content/types'

export const boardCopy = {
  lead: {
    es: 'Mi puesto actual, impreso como tablero de jugador: cada casilla del track es un mes en el banco.',
    en: 'My current role, printed as a player board: every square on the track is a month at the bank.',
  },
  now: { es: 'hoy', en: 'today' },
  trackLabel: { es: 'Track de turnos', en: 'Turn track' },
  months: { es: 'meses', en: 'months' },
  /** {n} = meses, {start} = mes de inicio. */
  trackSummary: { es: '{n} meses en el puesto, desde {start}', en: '{n} months in the role, since {start}' },
  actions: { es: 'Acciones del puesto', en: 'Role actions' },
  stack: { es: 'Piezas en juego', en: 'Pieces in play' },
  languages: { es: 'Idiomas', en: 'Languages' },
} satisfies Record<string, L10n>

export const marketCopy = {
  lead: {
    es: 'Mis habilidades como fichas de mercado, por nivel y grupo. Pasa el cursor o el foco por una ficha y verás en qué cartas se usa.',
    en: 'My skills as market tokens, by level and group. Hover or focus a token to see which cards use it.',
  },
  usedIn: { es: 'Se usa en', en: 'Used in' },
  atWork: { es: 'Se usa en el trabajo', en: 'Used at work' },
  idle: {
    es: 'Elige una ficha del mercado para ver dónde se usa.',
    en: 'Pick a market token to see where it is used.',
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
