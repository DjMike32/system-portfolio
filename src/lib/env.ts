import { useState } from 'react'
import { prefersReducedMotion } from './motion'

/**
 * Nivel de la capa 3D:
 * - high: escena completa, con sombras
 * - low: escritorio modesto (menos piezas, sin sombras, DPR 1)
 * - off: teléfonos, tabletas y equipos sin GPU; el inicio muestra el póster de la mesa
 * `?tier=high|low|off` lo fuerza (pruebas y capturas).
 */
export type Tier = 'high' | 'low' | 'off'

export interface Env {
  tier: Tier
  webgl: boolean
  reducedMotion: boolean
  coarsePointer: boolean
}

/**
 * Con `needsGpu`, un WebGL emulado por CPU cuenta como que no hay. Se mira el nombre del
 * renderizador porque Chrome ignora `failIfMajorPerformanceCaveat` con SwiftShader.
 */
function hasWebGL(needsGpu: boolean): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return false
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    return !(needsGpu && /swiftshader|llvmpipe|softpipe|basic render/i.test(renderer))
  } catch {
    return false
  }
}

export function detectEnv(): Env {
  if (typeof window === 'undefined') {
    return { tier: 'off', webgl: false, reducedMotion: true, coarsePointer: false }
  }
  const reducedMotion = prefersReducedMotion()
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches
  const forced = new URLSearchParams(window.location.search).get('tier')
  if (forced === 'high' || forced === 'low' || forced === 'off') {
    const webgl = hasWebGL(false)
    return { tier: webgl ? forced : 'off', webgl, reducedMotion, coarsePointer }
  }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  const webgl = hasWebGL(true)
  let tier: Tier = 'high'
  if (!webgl || nav.connection?.saveData || coarsePointer || window.innerWidth < 1024) tier = 'off'
  else if ((nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4) tier = 'low'
  return { tier, webgl, reducedMotion, coarsePointer }
}

/** Se detecta una vez por carga: cambiar de nivel en caliente no compensa. */
export function useEnv(): Env {
  const [env] = useState(detectEnv)
  return env
}
