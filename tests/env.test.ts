import { afterEach, describe, expect, it, vi } from 'vitest'
import { detectEnv } from '../src/lib/env'

/** Simula el equipo: qué WebGL da el navegador y si el puntero es táctil. */
function device({ gpu = true, touch = false, width = 1440, cores = 8, search = '' }) {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((_: string, opts?: WebGLContextAttributes) =>
    gpu || !opts?.failIfMajorPerformanceCaveat ? {} : null) as never)
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: touch && q.includes('coarse') }))
  vi.stubGlobal('innerWidth', width)
  vi.spyOn(navigator, 'hardwareConcurrency', 'get').mockReturnValue(cores)
  history.replaceState(null, '', `/${search}`)
  return detectEnv().tier
}

describe('nivel de la mesa 3D', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    history.replaceState(null, '', '/')
  })

  it('solo hay 3D en escritorio con GPU', () => {
    expect(device({})).toBe('high')
    expect(device({ cores: 4 })).toBe('low')
    expect(device({ touch: true })).toBe('off')
    expect(device({ width: 800 })).toBe('off')
    expect(device({ gpu: false })).toBe('off')
  })

  it('?tier lo fuerza, aun con WebGL emulado', () => {
    expect(device({ gpu: false, search: '?tier=high' })).toBe('high')
    expect(device({ search: '?tier=off' })).toBe('off')
  })
})
