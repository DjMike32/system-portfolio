import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { Flip } from 'gsap/Flip'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, CustomEase)

/**
 * Gramática de movimiento: con peso y táctil, las piezas tienen masa.
 * Levantar 180ms expo-out · voltear 520ms power3.inOut · caer y asentarse
 * 600ms con un solo rebote pequeño · los cubos viajan a velocidad constante.
 * Nada flota, nada se bambolea en reposo.
 */
export const EASE = {
  lift: 'expo.out',
  flip: 'power3.inOut',
  settle: CustomEase.create('settle', 'M0,0 C0.34,1.32 0.64,1 1,1'),
  slide: 'sine.inOut',
  draw: 'power2.inOut',
} as const

export const DUR = {
  lift: 0.18,
  flip: 0.52,
  settle: 0.6,
  draw: 0.9,
  /** Velocidad de los cubos sobre las vías, en unidades de mundo por segundo. */
  cubeSpeed: 1.6,
} as const

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export { gsap, ScrollTrigger, SplitText, Flip }
