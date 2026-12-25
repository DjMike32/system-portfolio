import { useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import * as THREE from 'three'
import { HUB_R, type Tableau } from './layout'

/**
 * Cámara fija del inicio: mira el tableau desde ~55° con la mesa en los dos
 * tercios derechos (desplazamiento de lente, sin girar). Solo se recalcula
 * cuando cambia el tamaño del canvas.
 */

export type Capture = 'poster' | 'og' | null

interface Pose {
  tx: number
  tz: number
  dist: number
  elev: number
  sx: number
  sy: number
}

type Rect = [number, number, number, number]

const DEG = Math.PI / 180

function corners(rects: { x: number; z: number; w: number; d: number }[], top: number): THREE.Vector3[] {
  return rects.flatMap((r) =>
    [-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => [0, top].map((y) => new THREE.Vector3(r.x + (sx * r.w) / 2, y, r.z + (sz * r.d) / 2)))),
  )
}

/** Distancia y desplazamiento de lente para que los puntos llenen `rect` (en NDC). */
function fit(points: THREE.Vector3[], elev: number, rect: Rect, fov: number, aspect: number): Pose {
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 400)
  const box = new THREE.Box3().setFromPoints(points)
  const center = new THREE.Vector3((box.min.x + box.max.x) / 2, 0, (box.min.z + box.max.z) / 2)
  const dir = new THREE.Vector3(0, Math.sin(elev), Math.cos(elev))
  const v = new THREE.Vector3()
  const measure = (dist: number) => {
    cam.position.copy(center).addScaledVector(dir, dist)
    cam.lookAt(center)
    cam.updateMatrixWorld()
    let x0 = Infinity
    let x1 = -Infinity
    let y0 = Infinity
    let y1 = -Infinity
    for (const p of points) {
      v.copy(p).project(cam)
      x0 = Math.min(x0, v.x)
      x1 = Math.max(x1, v.x)
      y0 = Math.min(y0, v.y)
      y1 = Math.max(y1, v.y)
    }
    return { x0, x1, y0, y1 }
  }
  let lo = 2
  let hi = 200
  for (let k = 0; k < 28; k++) {
    const mid = (lo + hi) / 2
    const b = measure(mid)
    if (b.x1 - b.x0 <= rect[1] - rect[0] && b.y1 - b.y0 <= rect[3] - rect[2]) hi = mid
    else lo = mid
  }
  const b = measure(hi)
  return {
    tx: center.x,
    tz: center.z,
    dist: hi,
    elev,
    sx: (rect[0] + rect[1]) / 2 - (b.x0 + b.x1) / 2,
    sy: (rect[2] + rect[3]) / 2 - (b.y0 + b.y1) / 2,
  }
}

const HERO_RECT: Rect = [-0.3, 0.95, -0.88, 0.78]
const CAPTURE_RECT: Record<NonNullable<Capture>, Rect> = {
  poster: [-0.95, 0.95, -0.93, 0.92],
  og: [-0.06, 0.96, -0.9, 0.88],
}

export function Rig({ layout, capture }: { layout: Tableau; capture: Capture }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)

  useLayoutEffect(() => {
    const all = [
      ...corners(layout.cards, 0.3),
      ...corners(
        layout.hubs.map((h) => ({ x: h.x, z: h.z, w: 2 * HUB_R, d: 2 * HUB_R })),
        0.1,
      ),
      ...corners(
        layout.hubs.map((h) => h.label),
        0,
      ),
    ]
    const pose = fit(all, 55 * DEG, capture ? CAPTURE_RECT[capture] : HERO_RECT, camera.fov, size.width / Math.max(1, size.height))
    camera.position.set(pose.tx, Math.sin(pose.elev) * pose.dist, pose.tz + Math.cos(pose.elev) * pose.dist)
    camera.lookAt(pose.tx, 0, pose.tz)
    camera.setViewOffset(size.width, size.height, (-pose.sx * size.width) / 2, (pose.sy * size.height) / 2, size.width, size.height)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    invalidate()
  }, [layout, capture, camera, size.width, size.height, invalidate])

  return null
}
