import { afterEach, describe, expect, it, vi } from 'vitest'
import { stage } from '../src/lib/stage'

describe('stage store', () => {
  afterEach(() => stage.reset())

  it('notifica solo cuando cambia un valor', () => {
    const listener = vi.fn()
    const unsubscribe = stage.subscribe(listener)
    stage.set({ focusedProject: 'mixedgames' })
    stage.set({ focusedProject: 'mixedgames' })
    expect(listener).toHaveBeenCalledTimes(1)
    expect(stage.get().focusedProject).toBe('mixedgames')
    unsubscribe()
    stage.set({ focusedProject: null })
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
