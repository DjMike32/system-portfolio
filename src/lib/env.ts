import { useState } from 'react'
import { prefersReducedMotion } from './motion'

/**
 * Nivel de la capa 3D:
 * - high: escena completa con posproceso
 * - low: escena simplificada (menos piezas, sin posproceso, DPR 1)
 * - off: sin WebGL; la mesa es la textura CSS y las cartas son DOM
 * `?tier=high|low|off` lo fuerza (pruebas y capturas).
 */
export type Tier = 'high' | 'low' | 'off'

export interface Env {
  tier: Tier
  webgl: boolean
  reducedMotion: boolean
  coarsePointer: boolean
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export function detectEnv(): Env {
  if (typeof window === 'undefined') {
    return { tier: 'off', webgl: false, reducedMotion: true, coarsePointer: false }
  }
  const webgl = hasWebGL()
  const reducedMotion = prefersReducedMotion()
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches
  const forced = new URLSearchParams(window.location.search).get('tier')
  if (forced === 'high' || forced === 'low' || forced === 'off') {
    return { tier: webgl ? forced : 'off', webgl, reducedMotion, coarsePointer }
  }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  let tier: Tier = 'high'
  if (!webgl || nav.connection?.saveData) tier = 'off'
  else if (
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4 ||
    coarsePointer ||
    window.innerWidth < 768
  )
    tier = 'low'
  return { tier, webgl, reducedMotion, coarsePointer }
}

/** Se detecta una vez por carga: cambiar de nivel en caliente no compensa. */
export function useEnv(): Env {
  const [env] = useState(detectEnv)
  return env
}
