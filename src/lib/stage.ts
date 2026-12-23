import { useSyncExternalStore } from 'react'

/**
 * Puente entre el DOM y la escena 3D, sin re-renders por frame.
 * - El DOM escribe con `stage.set({...})` (ScrollTrigger, hover, foco).
 * - La escena lee `stage.get()` dentro de useFrame (sin React).
 * - Componentes React leen con `useStage(s => s.campo)`: el selector debe
 *   devolver un primitivo (string/number/boolean/null), nunca un objeto nuevo.
 */

export type SectionId = 'hero' | 'engine' | 'board' | 'market' | 'rulebook' | 'contact'
export const SECTION_IDS: readonly SectionId[] = ['hero', 'engine', 'board', 'market', 'rulebook', 'contact'] as const

export interface StageState {
  /** La escena WebGL cargó y pintó su primer frame. */
  ready: boolean
  /** 0..1: carga de texturas y modelos (marcador del track de puntos). */
  loadProgress: number
  /** Terminó el troquelado inicial (o se saltó). */
  introDone: boolean
  /** Sección visible y progreso 0..1 dentro de ella (lo escribe cada sección). */
  section: SectionId
  sectionProgress: number
  /** Carta levantada en «El motor» (id de proyecto) y si muestra su reverso. */
  focusedProject: string | null
  flipped: boolean
  /** Carta bajo el cursor o con foco de teclado. */
  hoveredProject: string | null
  /** Ficha del mercado activa: resalta las cartas que usan esa tecnología. */
  highlightedTech: string | null
}

const initial: StageState = {
  ready: false,
  loadProgress: 0,
  introDone: false,
  section: 'hero',
  sectionProgress: 0,
  focusedProject: null,
  flipped: false,
  hoveredProject: null,
  highlightedTech: null,
}

type Listener = () => void

function createStore<T extends object>(init: T) {
  let state = init
  const listeners = new Set<Listener>()
  return {
    get: () => state,
    set(patch: Partial<T>) {
      let changed = false
      for (const key in patch) {
        if (!Object.is(state[key], patch[key])) {
          changed = true
          break
        }
      }
      if (!changed) return
      state = { ...state, ...patch }
      listeners.forEach((l) => l())
    },
    subscribe(listener: Listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    /** Solo para tests. */
    reset() {
      state = init
      listeners.forEach((l) => l())
    },
  }
}

export const stage = createStore<StageState>(initial)

export function useStage<S extends string | number | boolean | null>(selector: (s: StageState) => S): S {
  return useSyncExternalStore(
    stage.subscribe,
    () => selector(stage.get()),
    () => selector(initial),
  )
}
