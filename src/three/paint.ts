import { Fragment, isValidElement, type ReactElement, type ReactNode } from 'react'
import { ResourceIcon } from '../components/icons/resources'
import { SuitIcon } from '../components/icons/suits'
import type { Project, ResourceId, Suit } from '../content/types'
import { rng } from './assets'
import { ART_PALETTE, INK, INK_FAINT, INK_SOFT, inkOn, RESOURCE_COLOR, STOCK, STOCK_SHADE, SUIT_COLOR, WOOD } from './palette'

/**
 * Impresión de las piezas en canvas (texturas de la escena). Los íconos son
 * los mismos componentes del sistema (SuitIcon, ResourceIcon), serializados a
 * SVG: son componentes puros, sin hooks, así que basta con llamarlos.
 */

const DISPLAY = '"Hepta Slab Variable", "Hepta Slab", serif'
const BODY = '"Atkinson Hyperlegible Next Variable", "Atkinson Hyperlegible Next", system-ui, sans-serif'
const DATA = '"Atkinson Hyperlegible Mono", ui-monospace, monospace'

function attrName(key: string): string {
  if (key === 'className') return 'class'
  return key === 'viewBox' ? key : key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)
}

function markup(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node).replace(/[<>&]/g, (c) => `&#${c.charCodeAt(0)};`)
  if (Array.isArray(node)) return node.map(markup).join('')
  if (!isValidElement(node)) return ''
  const { type, props } = node as ReactElement<Record<string, unknown> & { children?: ReactNode }>
  if (typeof type === 'function') return markup((type as (p: unknown) => ReactNode)(props))
  if ((type as unknown) === Fragment) return markup(props.children)
  const attrs = Object.entries(props)
    .filter(([k, v]) => k !== 'children' && v != null && v !== false && typeof v !== 'object' && typeof v !== 'function')
    .map(([k, v]) => ` ${attrName(k)}="${String(v).replace(/"/g, '&quot;')}"`)
    .join('')
  return `<${String(type)}${attrs}>${markup(props.children)}</${String(type)}>`
}

const iconCache = new Map<string, Promise<HTMLImageElement>>()

function iconImage(key: string, node: ReactNode, color: string): Promise<HTMLImageElement> {
  const id = `${key}|${color}`
  let job = iconCache.get(id)
  if (!job) {
    const svg = markup(node).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"').replaceAll('currentColor', color)
    const img = new Image()
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    job = img.decode().then(() => img)
    iconCache.set(id, job)
  }
  return job
}

export const suitImage = (suit: Suit, color: string, size = 128) =>
  iconImage(`suit:${suit}:${size}`, SuitIcon({ suit, size, color }), color)
export const resourceImage = (id: ResourceId, color: string, size = 128) =>
  iconImage(`res:${id}:${size}`, ResourceIcon({ id, size }), color)

/** Espera las tipografías del mundo (con tope: si no llegan, se imprime con el respaldo). */
export function fontsReady(): Promise<void> {
  const wanted = [`800 40px ${DISPLAY}`, `700 40px ${DISPLAY}`, `400 20px ${BODY}`, `700 20px ${BODY}`, `700 20px ${DATA}`]
  const all = Promise.all(wanted.map((f) => document.fonts.load(f).catch(() => [])))
  return Promise.race([all, new Promise((r) => setTimeout(r, 2500))]).then(() => undefined)
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[]) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= width || !line) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept[maxLines - 1]
    while (ctx.measureText(`${last}…`).width > width && last.includes(' ')) last = last.slice(0, last.lastIndexOf(' '))
    kept[maxLines - 1] = `${last}…`
    return kept
  }
  return lines
}

/** Escribe en una línea, achicando la letra hasta que quepa. */
function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, font: (px: number) => string, px: number) {
  let size = px
  ctx.font = font(size)
  while (ctx.measureText(text).width > width && size > 10) ctx.font = font(--size)
  ctx.fillText(text, x, y)
}

function hashId(id: string): number {
  let h = 2166136261
  for (let k = 0; k < id.length; k++) h = Math.imul(h ^ id.charCodeAt(k), 16777619)
  return h >>> 0
}

/** Arte de respaldo de la ventana: una pantalla esquemática en la paleta del proyecto. */
function paintArt(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, w: number, h: number) {
  const [bg, surface, accent, second = accent] = ART_PALETTE[id] ?? [INK, INK_SOFT, WOOD, STOCK]
  const rnd = rng(hashId(id))
  ctx.fillStyle = bg
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = surface
  ctx.fillRect(x, y, w, h * 0.13)
  ctx.fillStyle = accent
  roundRect(ctx, x + w * 0.04, y + h * 0.035, w * 0.16, h * 0.06, h * 0.03)
  ctx.fill()
  const cols = 2 + Math.floor(rnd() * 2)
  const gap = w * 0.035
  const cw = (w - gap * (cols + 1)) / cols
  for (let c = 0; c < cols; c++) {
    const cx = x + gap + c * (cw + gap)
    const top = y + h * 0.19
    const ch = h * (0.42 + rnd() * 0.3)
    ctx.fillStyle = surface
    roundRect(ctx, cx, top, cw, ch, 8)
    ctx.fill()
    ctx.fillStyle = c % 2 ? second : accent
    ctx.globalAlpha = 0.9
    roundRect(ctx, cx + cw * 0.08, top + ch * 0.1, cw * (0.35 + rnd() * 0.4), ch * 0.1, 4)
    ctx.fill()
    ctx.globalAlpha = 0.45
    for (let k = 0; k < 3; k++) {
      roundRect(ctx, cx + cw * 0.08, top + ch * (0.32 + k * 0.17), cw * (0.5 + rnd() * 0.4), ch * 0.06, 3)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
}

export interface FaceCopy {
  pitch: string
  cost: string
  production: string
  sealed: string
}

export interface CardArt {
  suit: Record<Suit, { on: HTMLImageElement; ink: HTMLImageElement; tint: HTMLImageElement }>
  resource: Record<ResourceId, HTMLImageElement>
}

/** Íconos que necesitan las cartas, ya rasterizados. */
export async function cardArt(): Promise<CardArt> {
  const suits = (['commerce', 'core', 'agents', 'craft'] as Suit[]).map(async (s) => {
    const [on, ink, tint] = await Promise.all([
      suitImage(s, SUIT_COLOR[s].on),
      suitImage(s, INK),
      suitImage(s, SUIT_COLOR[s].color),
    ])
    return [s, { on, ink, tint }] as const
  })
  const resources = (Object.keys(RESOURCE_COLOR) as ResourceId[]).map(async (r) => [r, await resourceImage(r, INK)] as const)
  return {
    suit: Object.fromEntries(await Promise.all(suits)) as CardArt['suit'],
    resource: Object.fromEntries(await Promise.all(resources)) as CardArt['resource'],
  }
}

export const FACE_ASPECT = 716 / 512

/** Cara de la carta: banda del palo, ventana de arte, coste → producción y texto de reglas. */
export function paintFace(canvas: HTMLCanvasElement, p: Project, copy: FaceCopy, art: CardArt, poster: HTMLImageElement | null) {
  const ctx = canvas.getContext('2d')!
  const W = canvas.width
  const H = canvas.height
  const u = W / 512
  const suit = SUIT_COLOR[p.suit]
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = STOCK
  ctx.fillRect(0, 0, W, H)
  // filete impreso
  ctx.strokeStyle = 'rgb(27 23 20 / 0.16)'
  ctx.lineWidth = 2 * u
  roundRect(ctx, 14 * u, 14 * u, W - 28 * u, H - 28 * u, 16 * u)
  ctx.stroke()

  // banda del palo
  ctx.fillStyle = suit.color
  roundRect(ctx, 24 * u, 24 * u, W - 48 * u, 84 * u, [12 * u, 12 * u, 3 * u, 3 * u])
  ctx.fill()
  ctx.fillStyle = suit.deep
  ctx.fillRect(24 * u, 104 * u, W - 48 * u, 4 * u)
  ctx.drawImage(art.suit[p.suit].on, 40 * u, 44 * u, 40 * u, 40 * u)
  ctx.fillStyle = suit.on
  fitText(ctx, p.name, 96 * u, 80 * u, W - 140 * u, (px) => `800 ${px}px ${DISPLAY}`, 40 * u)

  // ventana de arte 16:10
  const ax = 24 * u
  const ay = 120 * u
  const aw = W - 48 * u
  const ah = aw / 1.6
  ctx.save()
  roundRect(ctx, ax, ay, aw, ah, 6 * u)
  ctx.clip()
  if (poster) {
    const scale = Math.max(aw / poster.width, ah / poster.height)
    const sw = aw / scale
    const sh = ah / scale
    ctx.drawImage(poster, (poster.width - sw) / 2, (poster.height - sh) / 2, sw, sh, ax, ay, aw, ah)
  } else paintArt(ctx, p.id, ax, ay, aw, ah)
  ctx.restore()
  ctx.strokeStyle = 'rgb(27 23 20 / 0.35)'
  ctx.lineWidth = 2 * u
  roundRect(ctx, ax, ay, aw, ah, 6 * u)
  ctx.stroke()

  // coste → producción con pictogramas en discos de haya
  const rowY = ay + ah + 20 * u
  ctx.fillStyle = INK_FAINT
  ctx.font = `700 ${17 * u}px ${BODY}`
  ctx.fillText(copy.cost, 28 * u, rowY + 14 * u)
  ctx.textAlign = 'right'
  ctx.fillText(copy.production, W - 28 * u, rowY + 14 * u)
  ctx.textAlign = 'left'
  const disc = 44 * u
  const pips = (list: ResourceId[], fromRight: boolean) =>
    list.forEach((r, k) => {
      const cx = fromRight ? W - 28 * u - disc / 2 - k * (disc + 6 * u) : 28 * u + disc / 2 + k * (disc + 6 * u)
      const cy = rowY + 24 * u + disc / 2
      ctx.fillStyle = RESOURCE_COLOR[r]
      ctx.beginPath()
      ctx.arc(cx, cy, disc / 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgb(27 23 20 / 0.45)'
      ctx.lineWidth = 1.5 * u
      ctx.stroke()
      ctx.drawImage(art.resource[r], cx - disc * 0.32, cy - disc * 0.32, disc * 0.64, disc * 0.64)
    })
  pips(p.consumes, false)
  pips(p.produces, true)
  // flecha del motor entre coste y producción
  const used = Math.max(p.consumes.length, 1) * (disc + 6 * u)
  const usedR = Math.max(p.produces.length, 1) * (disc + 6 * u)
  const arrowY = rowY + 24 * u + disc / 2
  const x0 = 28 * u + used + 4 * u
  const x1 = W - 28 * u - usedR - 4 * u
  if (x1 - x0 > 24 * u) {
    ctx.strokeStyle = INK_SOFT
    ctx.lineWidth = 3 * u
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(x0, arrowY)
    ctx.lineTo(x1, arrowY)
    ctx.moveTo(x1 - 9 * u, arrowY - 8 * u)
    ctx.lineTo(x1, arrowY)
    ctx.lineTo(x1 - 9 * u, arrowY + 8 * u)
    ctx.stroke()
  }

  // texto de reglas (el efecto de la carta)
  const boxY = rowY + 24 * u + disc + 16 * u
  const boxH = H - boxY - 60 * u
  ctx.fillStyle = STOCK_SHADE
  roundRect(ctx, 24 * u, boxY, W - 48 * u, boxH, 8 * u)
  ctx.fill()
  ctx.fillStyle = INK_SOFT
  ctx.font = `400 ${21 * u}px ${BODY}`
  const lines = wrap(ctx, copy.pitch, W - 80 * u, Math.max(1, Math.floor((boxH - 20 * u) / (27 * u))))
  lines.forEach((line, k) => ctx.fillText(line, 40 * u, boxY + 32 * u + k * 27 * u))

  // pie: periodo y forma del palo
  ctx.fillStyle = INK_SOFT
  ctx.font = `700 ${18 * u}px ${DATA}`
  ctx.fillText(p.period, 28 * u, H - 30 * u)
  ctx.drawImage(art.suit[p.suit].tint, W - 52 * u, H - 50 * u, 24 * u, 24 * u)
}

/** Dorso común del palo: trama de su forma sobre el tono profundo. */
export function paintBack(canvas: HTMLCanvasElement, suit: Suit, art: CardArt) {
  const ctx = canvas.getContext('2d')!
  const W = canvas.width
  const H = canvas.height
  const u = W / 512
  ctx.fillStyle = SUIT_COLOR[suit].deep
  ctx.fillRect(0, 0, W, H)
  ctx.globalAlpha = 0.28
  for (let y = 30 * u, row = 0; y < H; y += 46 * u, row++)
    for (let x = (row % 2 ? 23 : 0) * u + 20 * u; x < W; x += 46 * u) ctx.drawImage(art.suit[suit].tint, x, y, 22 * u, 22 * u)
  ctx.globalAlpha = 1
  ctx.strokeStyle = STOCK
  ctx.lineWidth = 4 * u
  roundRect(ctx, 22 * u, 22 * u, W - 44 * u, H - 44 * u, 18 * u)
  ctx.stroke()
  ctx.lineWidth = 1.5 * u
  roundRect(ctx, 32 * u, 32 * u, W - 64 * u, H - 64 * u, 12 * u)
  ctx.stroke()
}

/** Banda de sellado de una carta privada: nombre y sello del palo. */
export function paintBand(canvas: HTMLCanvasElement, p: Project, copy: FaceCopy, art: CardArt) {
  const ctx = canvas.getContext('2d')!
  const W = canvas.width
  const H = canvas.height
  const u = H / 112
  ctx.fillStyle = STOCK
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgb(27 23 20 / 0.5)'
  ctx.fillRect(0, 8 * u, W, 2 * u)
  ctx.fillRect(0, H - 10 * u, W, 2 * u)
  const seal = 64 * u
  ctx.fillStyle = SUIT_COLOR[p.suit].deep
  ctx.beginPath()
  ctx.arc(26 * u + seal / 2, H / 2, seal / 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.drawImage(art.suit[p.suit].on, 26 * u + seal * 0.25, H / 2 - seal * 0.25, seal * 0.5, seal * 0.5)
  ctx.fillStyle = INK
  ctx.textBaseline = 'middle'
  fitText(ctx, p.name, 26 * u + seal + 18 * u, H / 2 - 12 * u, W - seal - 70 * u, (px) => `800 ${px}px ${DISPLAY}`, 36 * u)
  ctx.fillStyle = INK_SOFT
  ctx.font = `700 ${20 * u}px ${BODY}`
  ctx.fillText(copy.sealed, 26 * u + seal + 18 * u, H / 2 + 22 * u)
}

/** Cara de un disco de servicio: haya teñida con el pictograma del recurso quemado. */
export async function paintHub(canvas: HTMLCanvasElement, resource: ResourceId, wood: HTMLImageElement | null) {
  const ctx = canvas.getContext('2d')!
  const S = canvas.width
  const color = RESOURCE_COLOR[resource]
  ctx.fillStyle = color
  ctx.fillRect(0, 0, S, S)
  if (wood) {
    ctx.globalCompositeOperation = 'multiply'
    ctx.globalAlpha = 0.55
    ctx.drawImage(wood, 0, 0, S, S)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }
  const ink = inkOn(color)
  ctx.strokeStyle = ink
  ctx.globalAlpha = 0.55
  ctx.lineWidth = S * 0.018
  ctx.beginPath()
  ctx.arc(S / 2, S / 2, S * 0.4, 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = 1
  const glyph = await resourceImage(resource, ink, 160)
  ctx.drawImage(glyph, S * 0.24, S * 0.24, S * 0.52, S * 0.52)
}

/** Rótulo incrustado en la mesa (nombre del servicio), fondo transparente. */
export function paintLabel(canvas: HTMLCanvasElement, name: string) {
  const ctx = canvas.getContext('2d')!
  const W = canvas.width
  const H = canvas.height
  ctx.clearRect(0, 0, W, H)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let px = H * 0.66
  const font = () => `700 ${px}px ${BODY}`
  ctx.font = font()
  while (ctx.measureText(name).width > W * 0.94 && px > 8) {
    px -= 1
    ctx.font = font()
  }
  ctx.fillStyle = 'rgb(0 0 0 / 0.55)'
  ctx.fillText(name, W / 2, H / 2 + px * 0.06)
  ctx.fillStyle = '#efe6d6'
  ctx.fillText(name, W / 2, H / 2)
}

/** Impresión de la plancha troquelada: tinta con las cuatro formas y el título de la caja. */
export function paintSheet(canvas: HTMLCanvasElement, art: CardArt, title: string) {
  const ctx = canvas.getContext('2d')!
  const W = canvas.width
  const H = canvas.height
  ctx.fillStyle = '#1f2433'
  ctx.fillRect(0, 0, W, H)
  const suits: Suit[] = ['commerce', 'core', 'agents', 'craft']
  ctx.globalAlpha = 0.16
  for (let y = 12, row = 0; y < H; y += 40, row++)
    for (let x = row % 2 ? 26 : 6, k = row; x < W; x += 52, k++) ctx.drawImage(art.suit[suits[k % 4]].tint, x, y, 20, 20)
  ctx.globalAlpha = 1
  ctx.fillStyle = STOCK
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  fitText(ctx, title, W / 2, H - H * 0.035, W * 0.6, (px) => `800 ${px}px ${DISPLAY}`, H * 0.045)
}
