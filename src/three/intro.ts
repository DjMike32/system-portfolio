import { CARD_D, CARD_W } from './layout'
import { CARD_T } from './pieces'

/**
 * Troquelado inicial como funciones puras del tiempo t (segundos):
 * plancha en reposo → las cartas saltan mostrando el canto → la plancha sale
 * de debajo → cada carta vuela a su sitio y cae con un solo asentamiento →
 * caen los hubs, se dibujan las vías y arrancan los cubos. Saltarlo es
 * evaluar con t = INTRO_END.
 */

export const SHEET_GAP = 0.16
const SHEET_REST = 0.45
const STAGGER = 0.025
const RISE = 0.18
const FLIGHT = 0.42
const SETTLE = 0.6
const LIFT = 0.55
const ARC = 0.42
const LAND_H = 0.3
/** Fracción del asentamiento en que la carta toca la mesa (antes, cae). */
const TOUCH = 0.4
export const DRAW = 0.5

const expoOut = (p: number) => (p >= 1 ? 1 : 1 - 2 ** (-10 * p))
const inOut = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - 4 * (1 - p) ** 3)
const easeIn = (p: number) => p ** 3

export interface Pose {
  x: number
  y: number
  z: number
  rx: number
  ry: number
  rz: number
}

export interface Target {
  x: number
  z: number
  tapped: boolean
  faceDown: boolean
}

/** Huecos de la plancha (filas de 5, 4, 4…) centrados en el origen. */
export function sheetSlots(n: number): [number, number][] {
  const rows = Math.ceil(n / 5)
  const sizes = Array.from({ length: rows }, (_, r) => Math.floor(n / rows) + (r < n % rows ? 1 : 0))
  return sizes.flatMap((size, r) =>
    Array.from(
      { length: size },
      (_, c) => [(c - (size - 1) / 2) * (CARD_W + SHEET_GAP), (r - (rows - 1) / 2) * (CARD_D + SHEET_GAP)] as [number, number],
    ),
  )
}

export function sheetSize(n: number): { w: number; d: number } {
  const rows = Math.ceil(n / 5)
  const cols = Math.ceil(n / rows)
  return { w: cols * (CARD_W + SHEET_GAP) + 0.5, d: rows * (CARD_D + SHEET_GAP) + 0.9 }
}

export function cardTimes(k: number) {
  const punch = SHEET_REST + k * STAGGER
  const fly = punch + RISE
  const land = fly + FLIGHT
  return { punch, fly, land, touch: land + SETTLE * TOUCH, done: land + SETTLE }
}

/** La plancha sale cuando la última carta ya está en el aire, antes de la primera caída. */
export function sheetWindow(n: number): [number, number] {
  const last = cardTimes(n - 1)
  return [last.fly, cardTimes(0).land]
}

export function sheetOffset(t: number, n: number): number {
  const [a, b] = sheetWindow(n)
  if (t <= a) return 0
  return t >= b ? 1 : easeIn((t - a) / (b - a))
}

export function introEnd(n: number): number {
  return cardTimes(n - 1).touch + DRAW + 0.3
}

export function cardPose(t: number, k: number, slot: [number, number], to: Target): Pose {
  const { punch, fly, land, done } = cardTimes(k)
  const rest = CARD_T / 2
  const yaw = to.tapped ? -Math.PI / 2 : 0
  const flip = to.faceDown ? Math.PI : 0
  const wobble = (k % 2 ? 1 : -1) * 0.12
  if (t >= done) return { x: to.x, y: rest, z: to.z, rx: 0, ry: yaw, rz: flip }
  if (t < punch) return { x: slot[0], y: rest, z: slot[1], rx: 0, ry: 0, rz: 0 }
  if (t < fly) {
    const e = expoOut((t - punch) / RISE)
    return { x: slot[0], y: rest + LIFT * e, z: slot[1], rx: -0.55 * e, ry: 0, rz: wobble * e }
  }
  if (t < land) {
    const p = (t - fly) / FLIGHT
    const e = inOut(p)
    return {
      x: slot[0] + (to.x - slot[0]) * e,
      y: rest + LIFT + ARC * Math.sin(Math.PI * p) - (LIFT - LAND_H) * e,
      z: slot[1] + (to.z - slot[1]) * e,
      rx: -0.55 + 0.47 * e,
      ry: yaw * e,
      rz: wobble + (flip - wobble) * e,
    }
  }
  // cae, toca, un solo rebote pequeño y queda quieta
  const p = (t - land) / SETTLE
  let y = 0
  if (p < TOUCH) y = LAND_H * (1 - (p / TOUCH) ** 2)
  else if (p < TOUCH + 0.3) y = 0.035 * Math.sin((Math.PI * (p - TOUCH)) / 0.3)
  return { x: to.x, y: rest + y, z: to.z, rx: p < TOUCH ? -0.08 * (1 - p / TOUCH) : 0, ry: yaw, rz: flip }
}

/** Altura de una pieza que cae desde h con un solo rebote (0 = apoyada). */
export function dropHeight(t: number, start: number, h = 0.6): number {
  const p = (t - start) / SETTLE
  if (p <= 0) return h
  if (p < TOUCH) return h * (1 - (p / TOUCH) ** 2)
  if (p < TOUCH + 0.3) return 0.03 * Math.sin((Math.PI * (p - TOUCH)) / 0.3)
  return 0
}

/** Avance 0..1 del trazo de una vía que arranca cuando su carta toca la mesa. */
export function drawProgress(t: number, start: number): number {
  return Math.min(1, Math.max(0, (t - start) / DRAW))
}
