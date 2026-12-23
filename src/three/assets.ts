import { BufferGeometry, CanvasTexture, ImageLoader, Mesh, NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { CHIP, WOOD } from './palette'

/**
 * Texturas horneadas (public/textures) y modelos (public/models). Cada una
 * nace como respaldo procedural en canvas y cambia a la imagen horneada si
 * llega: si falta o falla, la mesa igual se ve bien. Las cargas pasan por el
 * DefaultLoadingManager, así useProgress las cuenta.
 */

type Painter = (ctx: CanvasRenderingContext2D, size: number, rnd: () => number) => void

export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function paintCanvas(size: number, paint: Painter, seed = 7): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paint(canvas.getContext('2d')!, size, rng(seed))
  return canvas
}

/** Convierte la luminancia pintada (altura) en un mapa de normales. */
function toNormal(paintHeight: Painter, strength: number): Painter {
  return (ctx, size, rnd) => {
    paintHeight(ctx, size, rnd)
    const src = ctx.getImageData(0, 0, size, size)
    const out = ctx.createImageData(size, size)
    const hgt = (x: number, y: number) => src.data[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const dx = (hgt(x - 1, y) - hgt(x + 1, y)) * strength
        const dy = (hgt(x, y - 1) - hgt(x, y + 1)) * strength
        const len = Math.sqrt(dx * dx + dy * dy + 1)
        const k = (y * size + x) * 4
        out.data[k] = (dx / len) * 127.5 + 127.5
        out.data[k + 1] = (dy / len) * 127.5 + 127.5
        out.data[k + 2] = (1 / len) * 127.5 + 127.5
        out.data[k + 3] = 255
      }
    ctx.putImageData(out, 0, 0)
  }
}

/** Vetas: líneas onduladas horizontales que repiten sin costura. */
function grain(base: string, line: string, count: number, alpha: number): Painter {
  return (ctx, size, rnd) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, size, size)
    ctx.strokeStyle = line
    for (let k = 0; k < count; k++) {
      const y0 = rnd() * size
      const amp = 2 + rnd() * 6
      const waves = 1 + Math.floor(rnd() * 3)
      ctx.globalAlpha = alpha * (0.3 + rnd() * 0.7)
      ctx.lineWidth = 0.6 + rnd() * 2.2
      ctx.beginPath()
      for (let x = 0; x <= size; x += 8) {
        const y = y0 + Math.sin((x / size) * Math.PI * 2 * waves + k) * amp
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
}

function speckle(base: string, colors: string[], count: number): Painter {
  return (ctx, size, rnd) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, size, size)
    for (let k = 0; k < count; k++) {
      ctx.fillStyle = colors[k % colors.length]
      ctx.globalAlpha = 0.25 + rnd() * 0.5
      ctx.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 3, 1 + rnd() * 2)
    }
    ctx.globalAlpha = 1
  }
}

const linenWeave: Painter = (ctx, size, rnd) => {
  const img = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const v = 0.5 + 0.22 * Math.sin((x / size) * Math.PI * 2 * 96) + 0.22 * Math.sin((y / size) * Math.PI * 2 * 96) + (rnd() - 0.5) * 0.12
      const k = (y * size + x) * 4
      img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.max(0, Math.min(255, v * 255))
      img.data[k + 3] = 255
    }
  ctx.putImageData(img, 0, 0)
}

const flat = (value: number): Painter => (ctx, size) => {
  ctx.fillStyle = `rgb(${value},${value},${value})`
  ctx.fillRect(0, 0, size, size)
}

const loads: Promise<unknown>[] = []
const images = new Map<string, Promise<HTMLImageElement | null>>()
const imageLoader = new ImageLoader()

export function loadImage(url: string): Promise<HTMLImageElement | null> {
  let job = images.get(url)
  if (!job) {
    job = new Promise((resolve) => imageLoader.load(url, resolve, undefined, () => resolve(null)))
    images.set(url, job)
    loads.push(job)
  }
  return job
}

function baked(url: string, size: number, paint: Painter, color: boolean): Texture {
  const tex = new CanvasTexture(paintCanvas(size, paint))
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.colorSpace = color ? SRGBColorSpace : NoColorSpace
  tex.anisotropy = 8
  void loadImage(url).then((img) => {
    if (!img) return
    ;(tex as Texture).image = img
    // otra medida que el respaldo: se suelta la textura de la GPU para volver a subirla
    tex.dispose()
    tex.needsUpdate = true
  })
  return tex
}

export interface TableTextures {
  walnut: { map: Texture; normal: Texture; rough: Texture }
  linen: { normal: Texture; rough: Texture }
  chip: { map: Texture; normal: Texture }
  wood: { map: Texture; normal: Texture }
  /** Imagen horneada de la haya (para teñir los discos en canvas) cuando llega. */
  woodImage: Promise<HTMLImageElement | null>
}

let cache: TableTextures | null = null

export function tableTextures(): TableTextures {
  if (cache) return cache
  const walnutGrain = grain('#2a1a10', '#0d0704', 70, 0.55)
  const beechGrain = grain(WOOD, '#a8865a', 60, 0.35)
  cache = {
    walnut: {
      map: baked('/textures/walnut_albedo.webp', 512, walnutGrain, true),
      normal: baked('/textures/walnut_normal.webp', 256, toNormal(grain('#808080', '#000000', 50, 0.5), 2), false),
      rough: baked('/textures/walnut_rough.webp', 64, flat(150), false),
    },
    linen: {
      normal: baked('/textures/linen_normal.webp', 256, toNormal(linenWeave, 1.2), false),
      rough: baked('/textures/linen_rough.webp', 64, flat(215), false),
    },
    chip: {
      map: baked('/textures/chipboard_albedo.webp', 256, speckle(CHIP, ['#5f5951', '#b3ab9f', '#3f3a34'], 2600), true),
      normal: baked('/textures/chipboard_normal.webp', 256, toNormal(speckle('#808080', ['#000000', '#ffffff'], 2600), 1.5), false),
    },
    wood: {
      map: baked('/textures/wood_albedo.webp', 256, beechGrain, true),
      normal: baked('/textures/wood_normal.webp', 256, toNormal(grain('#808080', '#000000', 40, 0.4), 1.2), false),
    },
    woodImage: loadImage('/textures/wood_albedo.webp'),
  }
  return cache
}

/** Meeple horneado en Blender (alto 1, origen en la base) o null si no está. */
export function loadMeeple(): Promise<BufferGeometry | null> {
  const job = new GLTFLoader()
    .loadAsync('/models/meeple.glb')
    .then((gltf) => {
      let geometry: BufferGeometry | null = null
      gltf.scene.updateMatrixWorld(true)
      gltf.scene.traverse((o) => {
        if (!geometry && (o as Mesh).isMesh) geometry = (o as Mesh).geometry.clone().applyMatrix4(o.matrixWorld)
      })
      return geometry
    })
    .catch(() => null)
  loads.push(job)
  return job
}

/** Se resuelve cuando todas las cargas pedidas hasta ahora terminaron (bien o mal). */
export function loadsSettled(): Promise<void> {
  return Promise.all(loads).then(() => undefined)
}
