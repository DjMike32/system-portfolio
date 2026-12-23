import Lenis from 'lenis'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { gsap, prefersReducedMotion, ScrollTrigger } from './motion'

/**
 * Scroll suave con Lenis sincronizado con GSAP ScrollTrigger.
 * Con movimiento reducido o puntero táctil se usa el scroll nativo.
 */

const LenisContext = createContext<Lenis | null>(null)

export function ScrollProvider({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null)

  // Fuentes, pósters y secciones diferidas cambian la altura después del primer cálculo:
  // sin esto los triggers quedan desfasados y el índice marca la sección anterior.
  useEffect(() => {
    let height = document.body.scrollHeight
    let timer = 0
    const ro = new ResizeObserver(() => {
      if (document.body.scrollHeight === height) return
      height = document.body.scrollHeight
      window.clearTimeout(timer)
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200)
    })
    ro.observe(document.body)
    return () => {
      ro.disconnect()
      window.clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (prefersReducedMotion() || window.matchMedia('(pointer: coarse)').matches) return
    const instance = new Lenis({ lerp: 0.12, smoothWheel: true })
    instance.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => instance.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    setLenis(instance)
    return () => {
      gsap.ticker.remove(tick)
      instance.destroy()
      setLenis(null)
    }
  }, [])

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>
}

export function useLenis(): Lenis | null {
  return useContext(LenisContext)
}

/** Lleva a un ancla respetando Lenis y el movimiento reducido. */
export function scrollToId(id: string, lenis: Lenis | null): void {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { offset: 0 })
  else el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  el.focus({ preventScroll: true })
}
