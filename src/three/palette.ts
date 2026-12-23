import { Color } from 'three'
import type { ResourceId, Suit } from '../content/types'

/** Lee un token del tema (global.css); el respaldo solo cuenta si el CSS no cargó. */
function token(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

const hex = (c: Color) => `#${c.getHexString()}`
const lighten = (value: string, amount: number) => hex(new Color(value).lerp(new Color('#ffffff'), amount))

export const INK = token('--color-ink', '#1b1714')
export const INK_SOFT = token('--color-ink-soft', '#4a423b')
export const INK_FAINT = token('--color-ink-faint', '#6e655c')
export const STOCK = token('--color-stock', '#f3f1ec')
export const STOCK_SHADE = token('--color-stock-shade', '#e4e0d7')
export const CHIP = token('--color-chip', '#8a8379')
export const WOOD = token('--color-wood', '#d9c3a0')
export const WALNUT = token('--color-walnut-950', '#120c08')
export const LAMP = token('--color-lamp', '#ffd9a0')

export const SUIT_COLOR: Record<Suit, { color: string; deep: string; on: string }> = {
  commerce: { color: token('--color-carmine', '#c2362b'), deep: token('--color-carmine-deep', '#8f241c'), on: '#ffffff' },
  core: { color: token('--color-cobalt', '#2453a3'), deep: token('--color-cobalt-deep', '#183a75'), on: '#ffffff' },
  agents: { color: token('--color-maize', '#e3a21a'), deep: token('--color-maize-deep', '#a8740c'), on: INK },
  craft: { color: token('--color-jade', '#2e7a57'), deep: token('--color-jade-deep', '#1f5940'), on: '#ffffff' },
}

/**
 * Tinte de cada recurso (vías, cubos y discos). Sale de los palos, aclarado
 * para leerse sobre el nogal; core y despliegue son peltre y haya natural.
 */
export const RESOURCE_COLOR: Record<ResourceId, string> = {
  data: lighten(SUIT_COLOR.core.color, 0.22),
  ai: SUIT_COLOR.agents.color,
  media: lighten(SUIT_COLOR.craft.color, 0.12),
  mail: lighten(SUIT_COLOR.commerce.color, 0.1),
  signal: '#ece4d4',
  deploy: WOOD,
  core: '#9b978f',
}

/** Tinta para imprimir sobre un tinte (pictogramas de los discos). */
export function inkOn(color: string): string {
  const c = new Color(color)
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b > 0.35 ? INK : STOCK
}

/**
 * Paleta de cada proyecto (de los dossiers) para el arte de respaldo de la
 * carta mientras no hay póster: fondo, superficie y acentos.
 */
export const ART_PALETTE: Record<string, string[]> = {
  banhcafe: ['#0e1a14', '#1f3b2d', '#5fd38d', '#3d6fd9'],
  mixedgames: ['#0f172a', '#1e293b', '#fbbf24', '#2563eb'],
  'aura-espanola': ['#f6efe6', '#eadbc8', '#a8573f', '#3e2c23'],
  'life-os': ['#0f1115', '#181b22', '#7aa2ff', '#ff9b9b'],
  'job-hunter': ['#0d1117', '#161b22', '#58a6ff', '#3fb950'],
  jobmail: ['#0f172a', '#334155', '#22d3ee', '#94a3b8'],
  'agent-os': ['#0d1117', '#1c2330', '#4493f8', '#3fb950'],
  videos: ['#1d1a14', '#17545b', '#f4c34e', '#e2574c'],
  'meal-plater': ['#f3f7f3', '#e9f5ec', '#4caf7d', '#e85d5d'],
  ortonova: ['#f0f9ff', '#e0f2fe', '#0ea5e9', '#0f172a'],
  nutriplan: ['#f1f7f4', '#e4f0eb', '#12715b', '#b3261e'],
  'merge-balls': ['#1a1530', '#000000', '#b388ff', '#ffd166'],
  dotfiles: ['#020617', '#0b1220', '#2563eb', '#fbbf24'],
}
