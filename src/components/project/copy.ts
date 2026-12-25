import type { L10n, ProjectStatus } from '../../content/types'

/** Textos de interfaz de la sección de proyectos. */
export const engineCopy = {
  intro: {
    es: 'Sistemas completos, de la base de datos a la pantalla. Abre «Cómo está hecho» para ver el detalle de cada uno.',
    en: 'Complete systems, from the database to the screen. Open “How it is built” for the details of each one.',
  },
  more: { es: 'Más proyectos', en: 'More projects' },
  details: { es: 'Cómo está hecho', en: 'How it is built' },
  stack: { es: 'Tecnologías', en: 'Stack' },
  built: { es: 'Construí', en: 'What I built' },
  hard: { es: 'Lo difícil', en: 'The hard part' },
  facts: { es: 'Datos', en: 'Facts' },
  live: { es: 'Ver en vivo', en: 'View live' },
  repo: { es: 'Código', en: 'Code' },
  newTab: { es: '(abre otra pestaña)', en: '(opens a new tab)' },
  play: { es: 'Reproducir', en: 'Play' },
  pause: { es: 'Pausar', en: 'Pause' },
  status: {
    live: { es: 'En producción', en: 'Live' },
    active: { es: 'En desarrollo', en: 'In development' },
    private: { es: 'Privado', en: 'Private' },
    archived: { es: 'Archivado', en: 'Archived' },
  } satisfies Record<ProjectStatus, L10n>,
} as const
