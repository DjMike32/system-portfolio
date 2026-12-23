import type { Content, ProjectStatus, ResourceId, Suit } from '../content/types'

/**
 * Tableau de la mesa: dónde va cada carta, cada hub de servicio y por dónde
 * corre cada vía. Función pura (mismos datos → misma mesa) para poder probarla.
 * Unidades de mundo: el plano de la mesa es XZ; +Z apunta hacia el jugador.
 */

export const CARD_W = 1.26
export const CARD_D = 1.76
export const HUB_R = 0.25
/** Retícula de las vías: dos vías paralelas quedan a este paso. */
export const GRID = 0.1

/** Columnas vecinas comparten servicios (Docker, OpenCode, Vercel, YouTube): las vías quedan cortas. */
const COLUMNS: readonly Suit[] = ['core', 'agents', 'commerce', 'craft']
const AVENUE = 1.3
const STREET = 0.6
const MARGIN_X = 1.4
const MARGIN_Z = 1.3
/** Holgura de las vías alrededor de cartas, hubs y rótulos. */
const CARD_PAD = 0.12
const HUB_PAD = 0.08
const HUB_CLEAR = 0.3
const HUB_GAP = 0.45
const LABEL_D = 0.2
const LABEL_GAP = 0.05

export interface Rect {
  x: number
  z: number
  w: number
  d: number
}

export interface CardPlace extends Rect {
  id: string
  suit: Suit
  status: ProjectStatus
  col: number
  row: number
  /** Archivada: «girada» 90°, ocupa d × w. */
  tapped: boolean
}

export interface HubPlace {
  id: string
  name: string
  resource: ResourceId
  x: number
  z: number
  /** Rótulo incrustado bajo el disco. */
  label: Rect
}

/** in: el hub alimenta la carta · out: la carta alimenta el hub · both: ida y vuelta. */
export type Flow = 'in' | 'out' | 'both'

export interface TrackPlace {
  id: string
  project: string
  service: string
  resource: ResourceId
  flow: Flow
  /** Polilínea [x, z] del canto de la carta al centro del hub; tramos a 0/45/90°. */
  points: [number, number][]
  length: number
}

export interface Tableau {
  cards: CardPlace[]
  hubs: HubPlace[]
  tracks: TrackPlace[]
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
}

export function labelWidth(name: string): number {
  return 0.12 + name.length * 0.072
}

const DIRS: readonly [number, number][] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
]

/** Para cada diagonal, la otra diagonal de la misma celda (cruce en X). */
const CROSS = DIRS.map(([dx, dz]) => DIRS.findIndex(([x, z]) => x === -dx && z === dz))

/** Distancia de un punto a un rectángulo (0 si está dentro). */
function rectDistance(px: number, pz: number, r: Rect): number {
  const dx = Math.max(Math.abs(px - r.x) - r.w / 2, 0)
  const dz = Math.max(Math.abs(pz - r.z) - r.d / 2, 0)
  return Math.sqrt(dx * dx + dz * dz)
}

function rectsOverlap(a: Rect, b: Rect, gap = 0): boolean {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.z - b.z) < (a.d + b.d) / 2 + gap
}

function octile(dx: number, dz: number): number {
  const ax = Math.abs(dx)
  const az = Math.abs(dz)
  return Math.max(ax, az) + (Math.SQRT2 - 1) * Math.min(ax, az)
}

function flowFor(consumes: boolean, produces: boolean): Flow {
  if (consumes && produces) return 'both'
  return produces ? 'out' : 'in'
}

export function layoutTableau(content: Pick<Content, 'projects' | 'services'>): Tableau {
  // ── Cartas: una columna por palo, en el orden de lectura del contenido ──
  const columns = COLUMNS.map((suit) => content.projects.filter((p) => p.suit === suit))
  const colW = columns.map((list) => Math.max(CARD_W, ...list.map((p) => (p.status === 'archived' ? CARD_D : CARD_W))))
  const rowPitch = CARD_D + STREET
  const cards: CardPlace[] = []
  let left = 0
  columns.forEach((list, col) => {
    const x = left + colW[col] / 2
    list.forEach((p, row) => {
      const tapped = p.status === 'archived'
      cards.push({
        id: p.id,
        suit: p.suit,
        status: p.status,
        col,
        row,
        tapped,
        x,
        z: row * rowPitch + CARD_D / 2,
        w: tapped ? CARD_D : CARD_W,
        d: tapped ? CARD_W : CARD_D,
      })
    })
    left += colW[col] + AVENUE
  })
  const rows = Math.max(...columns.map((c) => c.length))
  const inner = { minX: 0, maxX: left - AVENUE, minZ: 0, maxZ: rows * rowPitch - STREET }
  const frame = {
    minX: inner.minX - MARGIN_X,
    maxX: inner.maxX + MARGIN_X,
    minZ: inner.minZ - MARGIN_Z,
    maxZ: inner.maxZ + MARGIN_Z,
  }
  const byId = new Map(cards.map((c) => [c.id, c]))

  // ── Retícula de rutas ──
  const ox = Math.floor(frame.minX / GRID) * GRID
  const oz = Math.floor(frame.minZ / GRID) * GRID
  const nx = Math.ceil((frame.maxX - ox) / GRID) + 1
  const nz = Math.ceil((frame.maxZ - oz) / GRID) + 1
  const px = (i: number) => ox + i * GRID
  const pz = (j: number) => oz + j * GRID
  const node = (i: number, j: number) => j * nx + i
  const hard = new Uint8Array(nx * nz) // cartas y rótulos: nadie pasa
  const hubOf = new Int16Array(nx * nz).fill(-1) // disco de un hub (con holgura)
  const occ = new Uint8Array(nx * nz) // familias de dirección ya usadas en el nodo
  const usedEdges = new Set<number>()

  const markRect = (r: Rect, pad: number) => {
    const i0 = Math.max(0, Math.ceil((r.x - r.w / 2 - pad - ox) / GRID))
    const i1 = Math.min(nx - 1, Math.floor((r.x + r.w / 2 + pad - ox) / GRID))
    const j0 = Math.max(0, Math.ceil((r.z - r.d / 2 - pad - oz) / GRID))
    const j1 = Math.min(nz - 1, Math.floor((r.z + r.d / 2 + pad - oz) / GRID))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) hard[node(i, j)] = 1
  }
  cards.forEach((c) => markRect(c, CARD_PAD))

  // ── Hubs: cada servicio, cerca de las cartas que lo usan (los más compartidos primero) ──
  const users = new Map<string, CardPlace[]>()
  for (const p of content.projects)
    for (const s of p.services) {
      const card = byId.get(p.id)
      if (card) users.set(s, [...(users.get(s) ?? []), card])
    }
  const services = content.services
    .filter((s) => users.has(s.id))
    .sort((a, b) => users.get(b.id)!.length - users.get(a.id)!.length || a.id.localeCompare(b.id))
  const avenues = columns.slice(0, -1).map((_, c) => cards.find((k) => k.col === c)!.x + colW[c] / 2 + AVENUE / 2)
  const axes = [...avenues, frame.minX + MARGIN_X / 2, frame.maxX - MARGIN_X / 2]
  // candidatos cada dos nodos cuyo disco deja sitio a las vías junto a las cartas
  const candidates: [number, number][] = []
  for (let j = 2; j < nz - 2; j += 2)
    for (let i = 2; i < nx - 2; i += 2) {
      const x = px(i)
      const z = pz(j)
      if (x - HUB_R < frame.minX || x + HUB_R > frame.maxX || z - HUB_R < frame.minZ) continue
      let clear = true
      for (const c of cards) if (rectDistance(x, z, c) < HUB_R + HUB_CLEAR) clear = false
      if (clear) candidates.push([i, j])
    }
  const hubs: HubPlace[] = []
  for (const s of services) {
    const list = users.get(s.id)!
    const lw = labelWidth(s.name)
    let best: { cost: number; i: number; j: number } | null = null
    for (const [i, j] of candidates) {
      const x = px(i)
      const z = pz(j)
      const label: Rect = { x, z: z + HUB_R + LABEL_GAP + LABEL_D / 2, w: lw, d: LABEL_D }
      if (label.x - lw / 2 < frame.minX || label.x + lw / 2 > frame.maxX || label.z + LABEL_D / 2 > frame.maxZ) continue
      let ok = true
      for (const c of cards) if (rectsOverlap(label, c, CARD_PAD)) ok = false
      for (const h of hubs)
        if (
          (h.x - x) ** 2 + (h.z - z) ** 2 < (2 * HUB_R + HUB_GAP) ** 2 ||
          rectsOverlap(label, h.label, 0.15) ||
          rectDistance(x, z, h.label) < HUB_R + 0.15 ||
          rectDistance(h.x, h.z, label) < HUB_R + 0.15
        )
          ok = false
      if (!ok) continue
      let cost = 0
      for (const c of list) cost += octile(Math.max(Math.abs(x - c.x) - c.w / 2, 0), Math.max(Math.abs(z - c.z) - c.d / 2, 0))
      // orden de mapa de tránsito: los hubs prefieren el eje de las avenidas
      let axis = Infinity
      for (const a of axes) axis = Math.min(axis, Math.abs(a - x))
      cost += 0.35 * axis
      if (!best || cost < best.cost - 1e-9) best = { cost, i, j }
    }
    if (!best) throw new Error(`layoutTableau: no hay sitio para el hub ${s.id}`)
    const x = px(best.i)
    const z = pz(best.j)
    const hub: HubPlace = {
      id: s.id,
      name: s.name,
      resource: s.resource,
      x,
      z,
      label: { x, z: z + HUB_R + LABEL_GAP + LABEL_D / 2, w: lw, d: LABEL_D },
    }
    hubs.push(hub)
    markRect(hub.label, 0.04)
  }
  hubs.forEach((h, k) => {
    const reach = HUB_R + HUB_PAD
    const span = Math.ceil(reach / GRID)
    const ci = Math.round((h.x - ox) / GRID)
    const cj = Math.round((h.z - oz) / GRID)
    for (let j = cj - span; j <= cj + span; j++)
      for (let i = ci - span; i <= ci + span; i++)
        if (i >= 0 && j >= 0 && i < nx && j < nz && Math.hypot(px(i) - h.x, pz(j) - h.z) <= reach) hubOf[node(i, j)] = k
  })

  // ── Vías: A* octilineal desde un puerto libre del canto de la carta hasta el hub ──
  const edges = content.projects.flatMap((p) =>
    p.services
      .map((s) => ({ p, card: byId.get(p.id)!, hub: hubs.findIndex((h) => h.id === s) }))
      .filter((e) => e.card && e.hub >= 0),
  )
  edges.sort(
    (a, b) =>
      rectDistance(hubs[a.hub].x, hubs[a.hub].z, a.card) - rectDistance(hubs[b.hub].x, hubs[b.hub].z, b.card) ||
      a.p.id.localeCompare(b.p.id) ||
      a.hub - b.hub,
  )

  const N = nx * nz * 8
  const gScore = new Float64Array(N)
  const parent = new Int32Array(N)
  const closed = new Uint8Array(N)
  const portUsed = new Uint8Array(nx * nz)
  const tracks: TrackPlace[] = []

  for (const { p, card, hub: hk } of edges) {
    const hub = hubs[hk]
    const ti = Math.round((hub.x - ox) / GRID)
    const tj = Math.round((hub.z - oz) / GRID)
    const target = node(ti, tj)
    const inTarget = (n: number) => hubOf[n] === hk
    const passable = (n: number) => !hard[n] && (hubOf[n] < 0 || hubOf[n] === hk)
    gScore.fill(Infinity)
    closed.fill(0)
    parent.fill(-1)
    const heap: number[] = []
    const fOf: number[] = []
    const push = (state: number, f: number) => {
      heap.push(state)
      fOf.push(f)
      let k = heap.length - 1
      while (k > 0) {
        const up = (k - 1) >> 1
        if (fOf[up] <= f) break
        heap[k] = heap[up]
        fOf[k] = fOf[up]
        heap[up] = state
        fOf[up] = f
        k = up
      }
    }
    const pop = (): number => {
      const top = heap[0]
      const lastS = heap.pop()!
      const lastF = fOf.pop()!
      if (heap.length) {
        heap[0] = lastS
        fOf[0] = lastF
        let k = 0
        for (;;) {
          const l = 2 * k + 1
          const r = l + 1
          let m = k
          if (l < heap.length && fOf[l] < fOf[m]) m = l
          if (r < heap.length && fOf[r] < fOf[m]) m = r
          if (m === k) break
          const hs = heap[k]
          heap[k] = heap[m]
          heap[m] = hs
          const hf = fOf[k]
          fOf[k] = fOf[m]
          fOf[m] = hf
          k = m
        }
      }
      return top
    }
    // heurística inflada: rutas casi óptimas con muchas menos expansiones
    const h = (i: number, j: number) => 1.5 * octile(i - ti, j - tj)

    // puertos: la primera fila de la retícula fuera del canto (con holgura), lejos de las esquinas
    const starts: { n: number; dir: number; edge: [number, number] }[] = []
    const addSide = (dir: number) => {
      const [dx, dz] = DIRS[dir]
      if (dx !== 0) {
        const edgeX = card.x + (dx * card.w) / 2
        const i = dx > 0 ? Math.ceil((edgeX + CARD_PAD - ox) / GRID + 1e-9) : Math.floor((edgeX - CARD_PAD - ox) / GRID - 1e-9)
        for (let j = Math.ceil((card.z - card.d / 2 + 0.25 - oz) / GRID); pz(j) <= card.z + card.d / 2 - 0.25; j++)
          starts.push({ n: node(i, j), dir, edge: [edgeX, pz(j)] })
      } else {
        const edgeZ = card.z + (dz * card.d) / 2
        const j = dz > 0 ? Math.ceil((edgeZ + CARD_PAD - oz) / GRID + 1e-9) : Math.floor((edgeZ - CARD_PAD - oz) / GRID - 1e-9)
        for (let i = Math.ceil((card.x - card.w / 2 + 0.25 - ox) / GRID); px(i) <= card.x + card.w / 2 - 0.25; i++)
          starts.push({ n: node(i, j), dir, edge: [px(i), edgeZ] })
      }
    }
    ;[0, 2, 4, 6].forEach(addSide)
    const startOf = new Map<number, (typeof starts)[number]>()
    for (const s of starts) {
      if (!passable(s.n) || occ[s.n] || portUsed[s.n]) continue
      const state = s.n * 8 + s.dir
      gScore[state] = 0
      startOf.set(state, s)
      push(state, h(s.n % nx, Math.floor(s.n / nx)))
    }

    let goal = -1
    while (heap.length) {
      const state = pop()
      if (closed[state]) continue
      closed[state] = 1
      const n = Math.floor(state / 8)
      if (n === target) {
        goal = state
        break
      }
      const dir = state % 8
      const i = n % nx
      const j = (n - i) / nx
      for (let nd = 0; nd < 8; nd++) {
        const turn = Math.min(Math.abs(nd - dir), 8 - Math.abs(nd - dir))
        if (turn > 2) continue
        const [dx, dz] = DIRS[nd]
        const ni = i + dx
        const nj = j + dz
        if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue
        const m = node(ni, nj)
        if (!passable(m)) continue
        const diagonal = dx !== 0 && dz !== 0
        // sin recortar esquinas de cartas en diagonal
        if (diagonal && (hard[node(i + dx, j)] || hard[node(i, j + dz)])) continue
        const inside = inTarget(m)
        const free = inTarget(n) && inside
        const edgeKey = nd < 4 ? n * 4 + nd : m * 4 + (nd - 4)
        if (!free && usedEdges.has(edgeKey)) continue
        let cost = diagonal ? Math.SQRT2 : 1
        cost += turn === 1 ? 2 : turn === 2 ? 6 : 0
        if (!inside && occ[m]) cost += 8
        if (!free && diagonal) {
          const a = node(i + dx, j)
          const crossDir = CROSS[nd]
          const crossKey = crossDir < 4 ? a * 4 + crossDir : node(i, j + dz) * 4 + (crossDir - 4)
          if (usedEdges.has(crossKey)) cost += 8
        }
        const next = m * 8 + nd
        const g = gScore[state] + cost
        if (g < gScore[next]) {
          gScore[next] = g
          parent[next] = state
          push(next, g + h(ni, nj))
        }
      }
    }
    if (goal < 0) throw new Error(`layoutTableau: sin ruta de ${p.id} a ${hub.id}`)

    const chain: number[] = []
    for (let s = goal; s >= 0; s = parent[s]) chain.push(s)
    chain.reverse()
    const start = startOf.get(chain[0])!
    portUsed[start.n] = 1
    const pts: [number, number][] = [start.edge]
    let prevDir = start.dir
    for (let k = 0; k < chain.length; k++) {
      const n = Math.floor(chain[k] / 8)
      const dir = chain[k] % 8
      const at: [number, number] = [px(n % nx), pz(Math.floor(n / nx))]
      if (k > 0 && dir !== prevDir) pts.push([px(Math.floor(chain[k - 1] / 8) % nx), pz(Math.floor(Math.floor(chain[k - 1] / 8) / nx))])
      prevDir = dir
      if (k === chain.length - 1) pts.push(at)
      if (k > 0) {
        const from = Math.floor(chain[k - 1] / 8)
        if (!(inTarget(from) && inTarget(n))) {
          usedEdges.add(dir < 4 ? from * 4 + dir : n * 4 + (dir - 4))
          occ[from] |= 1 << dir % 4
          occ[n] |= 1 << dir % 4
        }
      }
    }
    if (chain.length === 1) occ[start.n] |= 1 << start.dir % 4

    const points = pts.filter((pt, k) => k === 0 || pt[0] !== pts[k - 1][0] || pt[1] !== pts[k - 1][1])
    const service = content.services.find((s) => s.id === hub.id)!
    tracks.push({
      id: `${p.id}>${hub.id}`,
      project: p.id,
      service: hub.id,
      resource: service.resource,
      flow: flowFor(p.consumes.includes(service.resource), p.produces.includes(service.resource)),
      points,
      length: polylineLength(points),
    })
  }

  // ── Centrar la mesa en el origen ──
  const all = [
    ...cards.flatMap((c) => [
      [c.x - c.w / 2, c.z - c.d / 2],
      [c.x + c.w / 2, c.z + c.d / 2],
    ]),
    ...hubs.flatMap((h) => [
      [h.x - HUB_R, h.z - HUB_R],
      [h.label.x - h.label.w / 2, h.label.z + h.label.d / 2],
      [h.label.x + h.label.w / 2, h.label.z + h.label.d / 2],
      [h.x + HUB_R, h.z + HUB_R],
    ]),
    ...tracks.flatMap((t) => t.points),
  ]
  const minX = Math.min(...all.map((p) => p[0]))
  const maxX = Math.max(...all.map((p) => p[0]))
  const minZ = Math.min(...all.map((p) => p[1]))
  const maxZ = Math.max(...all.map((p) => p[1]))
  const cx = (minX + maxX) / 2
  const cz = (minZ + maxZ) / 2
  const shift = <T extends { x: number; z: number }>(o: T): T => ({ ...o, x: o.x - cx, z: o.z - cz })

  return {
    cards: cards.map(shift),
    hubs: hubs.map((h) => ({ ...shift(h), label: shift(h.label) })),
    tracks: tracks.map((t) => ({ ...t, points: t.points.map(([x, z]) => [x - cx, z - cz] as [number, number]) })),
    bounds: { minX: minX - cx, maxX: maxX - cx, minZ: minZ - cz, maxZ: maxZ - cz },
  }
}

export function polylineLength(points: [number, number][]): number {
  let total = 0
  for (let k = 1; k < points.length; k++) total += Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1])
  return total
}

/** Punto a la distancia `s` de la polilínea y el ángulo del tramo (para los cubos). */
export function pointAlong(points: [number, number][], s: number): [number, number, number] {
  let rest = Math.max(0, s)
  for (let k = 1; k < points.length; k++) {
    const [ax, az] = points[k - 1]
    const [bx, bz] = points[k]
    const len = Math.hypot(bx - ax, bz - az)
    if (rest <= len || k === points.length - 1) {
      const f = len > 0 ? Math.min(rest / len, 1) : 0
      return [ax + (bx - ax) * f, az + (bz - az) * f, Math.atan2(bz - az, bx - ax)]
    }
    rest -= len
  }
  return [points[0][0], points[0][1], 0]
}
