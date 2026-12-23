import { describe, expect, it } from 'vitest'
import { content } from '../src/content/content'
import { HUB_R, layoutTableau, pointAlong, type Rect } from '../src/three/layout'

const tableau = layoutTableau(content)

const inside = (x: number, z: number, r: Rect, shrink = 0) =>
  Math.abs(x - r.x) < r.w / 2 - shrink && Math.abs(z - r.z) < r.d / 2 - shrink

const overlap = (a: Rect, b: Rect) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2

const hubRect = (h: { x: number; z: number }): Rect => ({ x: h.x, z: h.z, w: 2 * HUB_R, d: 2 * HUB_R })

describe('layoutTableau', () => {
  it('pone cada proyecto una vez, en la columna de su palo, y gira las archivadas', () => {
    expect(tableau.cards.map((c) => c.id).sort()).toEqual(content.projects.map((p) => p.id).sort())
    for (const suit of new Set(content.projects.map((p) => p.suit))) {
      const cols = new Set(tableau.cards.filter((c) => c.suit === suit).map((c) => c.col))
      expect(cols.size).toBe(1)
    }
    for (const c of tableau.cards) expect(c.w > c.d).toBe(c.status === 'archived')
  })

  it('no solapa cartas, hubs ni rótulos', () => {
    const pieces: Rect[] = [...tableau.cards, ...tableau.hubs.map(hubRect), ...tableau.hubs.map((h) => h.label)]
    for (let a = 0; a < pieces.length; a++)
      for (let b = a + 1; b < pieces.length; b++) expect(overlap(pieces[a], pieces[b]), `${a}/${b}`).toBe(false)
  })

  it('traza cada tramo a un múltiplo de 45°', () => {
    for (const t of tableau.tracks)
      for (let k = 1; k < t.points.length; k++) {
        const [ax, az] = t.points[k - 1]
        const [bx, bz] = t.points[k]
        expect(Math.hypot(bx - ax, bz - az)).toBeGreaterThan(0)
        const deg = (Math.atan2(bz - az, bx - ax) * 180) / Math.PI
        const off = ((deg % 45) + 45) % 45
        expect(Math.min(off, 45 - off), `${t.id} tramo ${k}`).toBeLessThan(1e-6)
      }
  })

  it('une cada proyecto con el hub de cada uno de sus servicios', () => {
    for (const p of content.projects) {
      const card = tableau.cards.find((c) => c.id === p.id)!
      for (const s of p.services) {
        const found = tableau.tracks.filter((t) => t.project === p.id && t.service === s)
        expect(found, `${p.id} → ${s}`).toHaveLength(1)
        const hub = tableau.hubs.find((h) => h.id === s)!
        const [sx, sz] = found[0].points[0]
        const [ex, ez] = found[0].points.at(-1)!
        // empieza en el canto de su carta y termina en el centro del hub
        expect(inside(sx, sz, card, -1e-6) && !inside(sx, sz, card, 1e-6)).toBe(true)
        expect(Math.hypot(ex - hub.x, ez - hub.z)).toBeLessThan(1e-6)
      }
    }
    expect(tableau.tracks).toHaveLength(content.projects.reduce((n, p) => n + p.services.length, 0))
  })

  it('las vías no pasan bajo otras piezas ni se montan unas sobre otras', () => {
    const problems: string[] = []
    const covered = new Map<string, string>()
    for (const t of tableau.tracks) {
      const steps = Math.ceil(t.length / 0.02)
      for (let k = 1; k < steps; k++) {
        const [x, z] = pointAlong(t.points, (k / steps) * t.length)
        for (const c of tableau.cards) if (inside(x, z, c, 0.001)) problems.push(`${t.id} pisa ${c.id}`)
        for (const h of tableau.hubs) {
          if (inside(x, z, h.label)) problems.push(`${t.id} pisa el rótulo de ${h.id}`)
          if (h.id !== t.service && Math.hypot(x - h.x, z - h.z) <= HUB_R) problems.push(`${t.id} pisa ${h.id}`)
        }
      }
      // dos vías en el mismo carril: mismo punto y misma recta (cruzarse sí se puede)
      for (let k = 1; k < t.points.length; k++) {
        const [ax, az] = t.points[k - 1]
        const [bx, bz] = t.points[k]
        const flip = bz < az || (bz === az && bx < ax) ? -1 : 1
        const angle = Math.round((Math.atan2(flip * (bz - az), flip * (bx - ax)) * 180) / Math.PI)
        const n = Math.round(Math.hypot(bx - ax, bz - az) / 0.05)
        for (let s = 1; s < n; s++) {
          const x = ax + ((bx - ax) * s) / n
          const z = az + ((bz - az) * s) / n
          if (tableau.hubs.some((h) => Math.hypot(x - h.x, z - h.z) < HUB_R + 0.1)) continue
          const key = `${Math.round(x * 20)},${Math.round(z * 20)},${angle}`
          const prev = covered.get(key)
          if (prev !== undefined && prev !== t.id) problems.push(`${t.id} se monta sobre ${prev}`)
          covered.set(key, t.id)
        }
      }
    }
    expect([...new Set(problems)]).toEqual([])
  })

  it('es determinista', () => {
    expect(layoutTableau(content)).toEqual(tableau)
  })

  it('recorre la polilínea por distancia', () => {
    const t = tableau.tracks[0]
    expect(pointAlong(t.points, 0).slice(0, 2)).toEqual(t.points[0])
    const [x, z] = pointAlong(t.points, t.length)
    expect(x).toBeCloseTo(t.points.at(-1)![0])
    expect(z).toBeCloseTo(t.points.at(-1)![1])
  })
})
