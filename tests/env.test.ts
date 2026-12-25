import { afterEach, describe, expect, it, vi } from 'vitest'
import { detectEnv } from '../src/lib/env'

const GPU = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)'
// así se anuncia de verdad Chrome sin GPU
const CPU = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)'

/** Simula el equipo: qué renderizador anuncia el navegador (null = sin WebGL) y si el puntero es táctil. */
function device({ renderer = GPU as string | null, touch = false, width = 1440, cores = 8, search = '' }) {
  const gl = { getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1 }), getParameter: () => renderer }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue((renderer && gl) as never)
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
    expect(device({ renderer: CPU })).toBe('off')
    expect(device({ renderer: null })).toBe('off')
  })

  it('?tier lo fuerza, aun con WebGL emulado', () => {
    expect(device({ renderer: CPU, search: '?tier=high' })).toBe('high')
    expect(device({ search: '?tier=off' })).toBe('off')
  })
})
