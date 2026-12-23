import { useFrame, useThree } from '@react-three/fiber'
import { DepthOfField, EffectComposer, SMAA, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode, type DepthOfFieldEffect } from 'postprocessing'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { stage, type StageState } from '../lib/stage'
import { HUB_R, type Tableau } from './layout'

/**
 * Cámara guiada por el scroll: en el hero mira el tableau desde ~55° con la
 * mesa en los dos tercios derechos (desplazamiento de lente, sin girar); en
 * el motor se acerca a la carta enfocada y su corredor; en el reglamento queda
 * de fondo, lejos y desenfocada. Con tier high, el foco (DOF) va a la carta activa.
 */

export type Capture = 'poster' | 'og' | null

interface Pose {
  tx: number
  tz: number
  dist: number
  elev: number
  sx: number
  sy: number
  /** Profundidad de campo: alcance nítido (unidades) y tamaño del bokeh. */
  range: number
  bokeh: number
}

type Rect = [number, number, number, number]

const DEG = Math.PI / 180

function corners(rects: { x: number; z: number; w: number; d: number }[], top: number): THREE.Vector3[] {
  return rects.flatMap((r) =>
    [-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => [0, top].map((y) => new THREE.Vector3(r.x + (sx * r.w) / 2, y, r.z + (sz * r.d) / 2)))),
  )
}

/** Distancia y desplazamiento de lente para que los puntos llenen `rect` (en NDC). */
function fit(points: THREE.Vector3[], elev: number, rect: Rect, fov: number, aspect: number, range: number, bokeh: number): Pose {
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
    range,
    bokeh,
  }
}

function approach(v: number, target: number, dt: number, tau: number): number {
  return tau <= 0 ? target : v + (target - v) * (1 - Math.exp(-dt / tau))
}

const KEYS = ['tx', 'tz', 'dist', 'elev', 'sx', 'sy', 'range', 'bokeh'] as const

function mix(a: Pose, b: Pose, f: number): Pose {
  const out = { ...a }
  for (const k of KEYS) out[k] = a[k] + (b[k] - a[k]) * f
  return out
}

interface Props {
  layout: Tableau
  post: boolean
  reducedMotion: boolean
  capture: Capture
}

export function Rig({ layout, post, reducedMotion, capture }: Props) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  const dof = useRef<DepthOfFieldEffect>(null)

  const poses = useMemo(() => {
    const aspect = size.width / Math.max(1, size.height)
    const fov = camera.fov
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
    const corridorPoints = (ids: string[]) => {
      const cards = layout.cards.filter((c) => ids.includes(c.id))
      const hubs = layout.hubs.filter((h) => layout.tracks.some((t) => ids.includes(t.project) && t.service === h.id))
      return [
        ...corners(cards, 0.75),
        ...corners(
          hubs.map((h) => ({ x: h.x, z: h.z, w: 2 * HUB_R, d: 2 * HUB_R })),
          0.1,
        ),
        ...corners(
          hubs.map((h) => h.label),
          0,
        ),
      ]
    }
    const wide = size.width >= 1024 && aspect >= 1.15
    const overview = fit(all, 62 * DEG, [-0.9, 0.9, -0.84, 0.8], fov, aspect, 14, 0.8)
    const hero =
      capture === 'poster'
        ? fit(all, 55 * DEG, [-0.95, 0.95, -0.93, 0.92], fov, aspect, 30, 0)
        : capture === 'og'
          ? fit(all, 55 * DEG, [-0.06, 0.96, -0.9, 0.88], fov, aspect, 30, 0)
          : wide
            ? fit(all, 55 * DEG, [-0.3, 0.95, -0.88, 0.78], fov, aspect, 10, 1.3)
            : // pantalla angosta: el corredor de la primera columna, bajo el tablero del hero
              fit(
                corridorPoints(layout.cards.filter((c) => c.col === 0).map((c) => c.id)),
                55 * DEG,
                [-0.94, 0.94, -0.95, -0.05],
                fov,
                aspect,
                10,
                1.2,
              )
    const reading = { ...overview, dist: overview.dist * 1.25, range: 2.5, bokeh: 3 }
    const corridors = new Map<string, Pose>()
    const corridor = (id: string) => {
      let pose = corridors.get(id)
      if (!pose) {
        pose = fit(corridorPoints([id]), 58 * DEG, [-0.72, 0.72, -0.68, 0.66], fov, aspect, 1.8, 4)
        corridors.set(id, pose)
      }
      return pose
    }
    return { hero, overview, reading, corridor }
  }, [layout, size.width, size.height, camera.fov, capture])

  const current = useRef<Pose | null>(null)
  const focus = useMemo(() => new THREE.Vector3(), [])

  const desired = (s: StageState): Pose => {
    if (capture) return poses.hero
    switch (s.section) {
      case 'hero': {
        const k = Math.min(1, Math.max(0, (s.sectionProgress - 0.7) / 0.3))
        return mix(poses.hero, poses.overview, k * k * (3 - 2 * k))
      }
      case 'engine':
        return s.focusedProject ? poses.corridor(s.focusedProject) : poses.overview
      case 'rulebook':
        return poses.reading
      default:
        return poses.overview
    }
  }

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 20)
    const s = stage.get()
    const goal = desired(s)
    if (!current.current) current.current = { ...goal }
    const pose = current.current
    let moving = false
    for (const k of KEYS) {
      pose[k] = approach(pose[k], goal[k], dt, reducedMotion ? 0 : 0.42)
      if (Math.abs(pose[k] - goal[k]) > 1e-4 * Math.max(1, Math.abs(goal[k]))) moving = true
    }
    camera.position.set(pose.tx, Math.sin(pose.elev) * pose.dist, pose.tz + Math.cos(pose.elev) * pose.dist)
    camera.lookAt(pose.tx, 0, pose.tz)
    camera.setViewOffset(size.width, size.height, (-pose.sx * size.width) / 2, (pose.sy * size.height) / 2, size.width, size.height)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    const effect = dof.current
    if (effect) {
      const id = s.focusedProject ?? s.hoveredProject
      const card = id ? layout.cards.find((c) => c.id === id) : undefined
      focus.set(card?.x ?? pose.tx, card ? 0.4 : 0, card?.z ?? pose.tz)
      focus.applyMatrix4(camera.matrixWorldInverse)
      effect.cocMaterial.focusDistance = -focus.z
      effect.cocMaterial.focusRange = pose.range
      effect.bokehScale = pose.bokeh
    }
    if (moving) invalidate()
  })

  if (!post) return null
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <DepthOfField ref={dof} focusDistance={12} focusRange={10} bokehScale={1.3} resolutionScale={0.5} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <SMAA />
    </EffectComposer>
  )
}
