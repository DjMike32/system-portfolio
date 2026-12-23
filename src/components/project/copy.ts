import type { L10n, ProjectStatus } from '../../content/types'

/** Textos de interfaz de «El motor» (las cartas y su guía de lectura). */
export const engineCopy = {
  intro: {
    es: 'Cada carta es un proyecto. Se lee como en la mesa: el palo dice de qué familia es, el coste lo que consume, la producción lo que devuelve al motor y el efecto lo que hace.',
    en: 'Every card is a project. Read it like at the table: the suit is its family, the cost is what it consumes, the production is what it feeds back into the engine and the effect is what it does.',
  },
  aid: { es: 'Guía de lectura', en: 'Reading aid' },
  suits: { es: 'Palos', en: 'Suits' },
  resources: { es: 'Recursos', en: 'Resources' },
  states: { es: 'Estado', en: 'State' },
  effect: { es: 'Efecto', en: 'Effect' },
  cost: { es: 'Coste', en: 'Cost' },
  production: { es: 'Producción', en: 'Production' },
  stack: { es: 'Tecnologías', en: 'Stack' },
  consumes: { es: 'Consume', en: 'Consumes' },
  built: { es: 'Construí', en: 'What I built' },
  hard: { es: 'Lo difícil', en: 'The hard part' },
  facts: { es: 'Datos', en: 'Facts' },
  contents: { es: 'Contenido de la carta', en: 'Card contents' },
  missing: { es: 'No incluido', en: 'Not included' },
  live: { es: 'Ver en vivo', en: 'View live' },
  repo: { es: 'Código', en: 'Code' },
  newTab: { es: '(abre otra pestaña)', en: '(opens a new tab)' },
  play: { es: 'Reproducir', en: 'Play' },
  pause: { es: 'Pausar', en: 'Pause' },
  deck: { es: 'Cartas del motor', en: 'Engine cards' },
  starter: { es: 'Carta inicial', en: 'Starting card' },
  /** Estado `active` de la carta 'job': es el puesto de hoy, no un desarrollo. */
  currentRole: { es: 'Puesto actual', en: 'Current role' },
  status: {
    live: { es: 'En producción', en: 'Live' },
    active: { es: 'En desarrollo', en: 'In development' },
    private: { es: 'Privado', en: 'Private' },
    archived: { es: 'Archivado', en: 'Archived' },
  } satisfies Record<ProjectStatus, L10n>,
  /** Cómo se ve cada estado sobre la mesa: la forma, no solo el color. */
  statusForm: {
    live: { es: 'boca arriba, con cubo', en: 'face up, with a cube' },
    active: { es: 'boca arriba', en: 'face up' },
    private: { es: 'boca abajo, sellada', en: 'face down, sealed' },
    archived: { es: 'girada', en: 'tapped' },
  } satisfies Record<ProjectStatus, L10n>,
} as const
