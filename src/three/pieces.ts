import { BufferAttribute, BufferGeometry, ExtrudeGeometry, Path, Shape } from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { MEEPLE_PATH } from '../components/chrome/Meeple'
import { CARD_D, CARD_W } from './layout'

/** Grosor de la cartulina troquelada: el canto gris se ve al levantarla. */
export const CARD_T = 0.036
export const CORNER = 0.075
const BEVEL = 0.004

function roundedRect<T extends Shape | Path>(target: T, w: number, d: number, r: number, cx = 0, cz = 0) {
  const x = cx - w / 2
  const y = -cz - d / 2
  target.moveTo(x + r, y)
  target.lineTo(x + w - r, y)
  target.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  target.lineTo(x + w, y + d - r)
  target.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false)
  target.lineTo(x + r, y + d)
  target.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false)
  target.lineTo(x, y + r)
  target.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  return target
}

/** Extruye en Y (acostada sobre la mesa), centrada en el grosor, con UV 0..1 en las tapas. */
function lay(geo: ExtrudeGeometry, w: number, d: number, thickness: number): ExtrudeGeometry {
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, -(thickness - 2 * BEVEL) / 2, 0)
  const pos = geo.getAttribute('position')
  const uv = geo.getAttribute('uv')
  const caps = geo.groups[0]
  for (let k = caps.start; k < caps.start + caps.count; k++) uv.setXY(k, pos.getX(k) / w + 0.5, -pos.getZ(k) / d + 0.5)
  uv.needsUpdate = true
  return geo
}

/** Carta: grupos 0 = dorso (abajo), 1 = cara (arriba), 2 = canto de cartón. */
export function cardGeometry(): BufferGeometry {
  const geo = lay(
    new ExtrudeGeometry(roundedRect(new Shape(), CARD_W, CARD_D, CORNER), {
      depth: CARD_T - 2 * BEVEL,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 2,
      curveSegments: 6,
    }),
    CARD_W,
    CARD_D,
    CARD_T,
  )
  const [caps, sides] = geo.groups
  const half = caps.count / 2
  geo.clearGroups()
  geo.addGroup(caps.start, half, 0)
  geo.addGroup(caps.start + half, half, 1)
  geo.addGroup(sides.start, sides.count, 2)
  return geo
}

/** Plancha troquelada con un hueco por carta (grupos 0 = tapas impresas, 1 = cantos). */
export function sheetGeometry(w: number, d: number, slots: [number, number][]): BufferGeometry {
  const kerf = 0.014
  const shape = roundedRect(new Shape(), w, d, 0.12)
  for (const [x, z] of slots) shape.holes.push(roundedRect(new Path(), CARD_W + kerf, CARD_D + kerf, CORNER, x, z))
  return lay(
    new ExtrudeGeometry(shape, {
      depth: CARD_T - 2 * BEVEL,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 1,
      curveSegments: 5,
    }),
    w,
    d,
    CARD_T,
  )
}

/** Meeple de respaldo: el perfil del favicon extruido, alto 1 y origen en la base. */
export function meepleGeometry(): BufferGeometry {
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="${MEEPLE_PATH}"/></svg>`)
  const shapes = svg.paths.flatMap((p) => SVGLoader.createShapes(p))
  const geo = new ExtrudeGeometry(shapes, {
    depth: 13,
    bevelEnabled: true,
    bevelThickness: 2.2,
    bevelSize: 1.6,
    bevelSegments: 3,
    curveSegments: 10,
  })
  geo.computeBoundingBox()
  const box = geo.boundingBox!
  // girar 180° en X endereza el eje Y del SVG sin invertir las caras
  geo.translate(-(box.min.x + box.max.x) / 2, -box.max.y, -(box.min.z + box.max.z) / 2)
  geo.scale(1, -1, -1)
  const height = box.max.y - box.min.y
  geo.scale(1 / height, 1 / height, 1 / height)
  return geo
}

/**
 * Vía incrustada: ranura oscura y filete de color en una sola malla (colores
 * por vértice), con un cuadrilátero cada `step` para dibujarla por partes.
 * Devuelve cuántos índices ocupa cada paso (drawRange = paso × índices).
 */
export function ribbonGeometry(points: [number, number][], inlay: number, groove: number, step = 0.08) {
  const samples: [number, number][] = [points[0]]
  for (let k = 1; k < points.length; k++) {
    const [ax, az] = points[k - 1]
    const [bx, bz] = points[k]
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step))
    for (let s = 1; s <= n; s++) samples.push([ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n])
  }
  const dirOf = (a: [number, number], b: [number, number]) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
  }
  const count = samples.length
  const position = new Float32Array(count * 4 * 3)
  const color = new Float32Array(count * 4 * 3)
  const normal = new Float32Array(count * 4 * 3)
  for (let k = 0; k < count; k++) {
    const prev = dirOf(samples[Math.max(0, k - 1)], samples[Math.max(1, k)])
    const next = dirOf(samples[Math.min(count - 2, k)], samples[Math.min(count - 1, k + 1)])
    // inglete: media de las normales, alargada para mantener el ancho en el codo
    let nx = -(prev[1] + next[1])
    let nz = prev[0] + next[0]
    const len = Math.hypot(nx, nz) || 1
    nx /= len
    nz /= len
    const miter = 1 / Math.max(0.5, nx * -prev[1] + nz * prev[0])
    const widths = [groove, groove, inlay, inlay]
    const sides = [1, -1, 1, -1]
    for (let v = 0; v < 4; v++) {
      const o = (k * 4 + v) * 3
      const half = (widths[v] / 2) * sides[v] * miter
      position[o] = samples[k][0] + nx * half
      position[o + 1] = v < 2 ? 0.0012 : 0.0026
      position[o + 2] = samples[k][1] + nz * half
      const shade = v < 2 ? 0.06 : 1
      color[o] = color[o + 1] = color[o + 2] = shade
      normal[o + 1] = 1
    }
  }
  const index: number[] = []
  for (let k = 0; k < count - 1; k++)
    for (const base of [0, 2]) {
      const a = k * 4 + base
      const b = (k + 1) * 4 + base
      index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('color', new BufferAttribute(color, 3))
  geometry.setAttribute('normal', new BufferAttribute(normal, 3))
  geometry.setIndex(index)
  return { geometry, steps: count - 1, perStep: 12 }
}
