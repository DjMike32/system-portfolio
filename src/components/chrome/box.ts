import type { Content } from '../../content/types'

export interface BoxContents {
  cards: number
  live: number
  services: number
  suits: number
}

/** Lo que trae la caja, contado del contenido real: nunca un número escrito a mano. */
export function boxContents(c: Pick<Content, 'projects' | 'services'>): BoxContents {
  return {
    cards: c.projects.length,
    live: c.projects.filter((p) => p.status === 'live').length,
    services: c.services.length,
    suits: new Set(c.projects.map((p) => p.suit)).size,
  }
}
