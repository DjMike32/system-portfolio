import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { techKey } from '../components/icons/tech'
import { content } from '../content/content'
import type { L10n } from '../content/types'
import { useI18n } from '../lib/i18n'
import { DUR } from '../lib/motion'
import { stage, type StageState } from '../lib/stage'
import { loadImage, loadMeeple, loadsSettled, tableTextures } from './assets'
import { cardPose, cardTimes, DRAW, drawProgress, dropHeight, introEnd, sheetOffset, sheetSize, sheetSlots, sheetWindow } from './intro'
import { CARD_D, CARD_W, HUB_R, pointAlong, type Tableau as Layout, type TrackPlace } from './layout'
import { cardArt, FACE_ASPECT, fontsReady, paintBack, paintBand, paintFace, paintHub, paintLabel, paintSheet, type CardArt } from './paint'
import { RESOURCE_COLOR, STOCK, SUIT_COLOR } from './palette'
import { CARD_T, cardGeometry, meepleGeometry, ribbonGeometry, sheetGeometry } from './pieces'

const T = {
  cost: { es: 'Coste', en: 'Cost' },
  production: { es: 'Producción', en: 'Production' },
  sealed: { es: 'Privado: arquitectura y demo sintética', en: 'Private: architecture and synthetic demo' },
} satisfies Record<string, L10n>

const HUB_H = 0.1
const CUBE = 0.085
const TRACK_W = 0.045
const GROOVE_W = 0.075
/** Atenuado sin perder lectura: las piezas fuera del corredor quedan a este brillo. */
const DIM = 0.5
const MEEPLE_H = 0.42

export type Phase = 'wait' | 'run' | 'done'

interface Props {
  layout: Layout
  tier: 'high' | 'low'
  reducedMotion: boolean
  /** Captura del póster/OG: estado final, sin cursor ni cubos en marcha. */
  still: boolean
  onSettled: () => void
}

/** Acerca v a target con constante de tiempo tau (s); tau 0 = salto. */
function approach(v: number, target: number, dt: number, tau: number): number {
  return tau <= 0 ? target : v + (target - v) * (1 - Math.exp(-dt / tau))
}

function litSet(s: StageState): Set<string> {
  const lit = new Set<string>()
  if (s.focusedProject) lit.add(s.focusedProject)
  if (s.hoveredProject) lit.add(s.hoveredProject)
  if (s.highlightedTech) {
    const key = techKey(s.highlightedTech)
    for (const p of content.projects) if (p.stack.some((x) => techKey(x) === key)) lit.add(p.id)
  }
  return lit
}

function canvasTexture(w: number, h: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/** Posición a lo largo de la vía: velocidad constante, frena al entrar y salir del hub. */
function cubeDistance(track: TrackPlace, u: number, toHub: boolean): number {
  const L = track.length
  const b = Math.min(0.55, L * 0.4)
  const forward = (v: number) => {
    if (v <= L - b) return v
    const k = Math.min(1, (v - (L - b)) / (2 * b))
    return L - b + b * (1 - (1 - k) ** 2)
  }
  return toHub ? forward(u) : forward(L + b - u)
}

export function Tableau({ layout, tier, reducedMotion, still, onSettled }: Props) {
  const { t, locale } = useI18n()
  const invalidate = useThree((s) => s.invalidate)
  const camera = useThree((s) => s.camera)
  const tex = useMemo(() => tableTextures(), [])
  const projects = content.projects
  const n = projects.length
  const faceW = tier === 'high' ? 512 : 384

  // ── Recursos de la escena (una vez) ──
  const scene = useMemo(() => {
    const disposables: { dispose: () => void }[] = []
    const keep = <T extends { dispose: () => void }>(o: T) => (disposables.push(o), o)
    tex.walnut.map.repeat.set(9, 9)
    tex.walnut.normal.repeat.set(9, 9)
    tex.walnut.rough.repeat.set(9, 9)
    tex.linen.normal.repeat.set(3, 4)
    tex.linen.rough.repeat.set(3, 4)
    tex.chip.map.repeat.set(4, 4)
    tex.chip.normal.repeat.set(4, 4)

    const cardGeo = keep(cardGeometry())
    const cubeGeo = keep(new RoundedBoxGeometry(CUBE, CUBE, CUBE, 2, 0.013))
    const hubGeo = keep(new THREE.CylinderGeometry(HUB_R, HUB_R, HUB_H, 48, 1))
    const bandGeo = keep(new THREE.BoxGeometry(CARD_W + 0.014, CARD_T + 0.01, 0.34))

    const stock = (map: THREE.Texture | null) =>
      keep(
        new THREE.MeshStandardMaterial({
          map,
          normalMap: tex.linen.normal,
          normalScale: new THREE.Vector2(0.55, 0.55),
          roughnessMap: tex.linen.rough,
          roughness: 0.92,
        }),
      )
    const chip = () => keep(new THREE.MeshStandardMaterial({ map: tex.chip.map, normalMap: tex.chip.normal, roughness: 0.95 }))
    const dyed = (color: string) =>
      keep(new THREE.MeshStandardMaterial({ map: tex.wood.map, normalMap: tex.wood.normal, color, roughness: 0.62 }))

    const backTex = Object.fromEntries(
      (['commerce', 'core', 'agents', 'craft'] as const).map((s) => [s, keep(canvasTexture(faceW, Math.round(faceW * FACE_ASPECT)))]),
    ) as Record<string, THREE.CanvasTexture>

    const cards = projects.map((p) => {
      const faceTex = keep(canvasTexture(faceW, Math.round(faceW * FACE_ASPECT)))
      const bandTex = p.status === 'private' ? keep(canvasTexture(512, 136)) : null
      if (bandTex) {
        // la cara de abajo de la banda queda arriba al voltear la carta
        bandTex.center.set(0.5, 0.5)
        bandTex.rotation = Math.PI
      }
      const plain = stock(null)
      plain.color.set(STOCK)
      return {
        id: p.id,
        faceTex,
        bandTex,
        face: stock(faceTex),
        back: stock(backTex[p.suit]),
        edge: chip(),
        band: bandTex ? [plain, plain, plain, stock(bandTex), plain, plain] : null,
        prod: p.status === 'live' ? dyed(SUIT_COLOR[p.suit].color) : null,
      }
    })

    const hubs = layout.hubs.map((h) => {
      const top = keep(canvasTexture(256, 256))
      const labelCanvas = Math.round((h.label.w / h.label.d) * 64)
      const label = keep(canvasTexture(labelCanvas, 64))
      return {
        top,
        label,
        side: dyed(RESOURCE_COLOR[h.resource]),
        cap: keep(new THREE.MeshStandardMaterial({ map: top, normalMap: tex.wood.normal, roughness: 0.6 })),
        labelMat: keep(
          new THREE.MeshStandardMaterial({ map: label, transparent: true, depthWrite: false, roughness: 0.55, opacity: 0 }),
        ),
        labelGeo: keep(new THREE.PlaneGeometry(h.label.w, h.label.d)),
      }
    })

    const tracks = layout.tracks.map((tr) => {
      const { geometry, steps, perStep } = ribbonGeometry(tr.points, TRACK_W, GROOVE_W)
      keep(geometry)
      const base = new THREE.Color(RESOURCE_COLOR[tr.resource])
      const mat = keep(
        new THREE.MeshStandardMaterial({
          color: base.clone(),
          vertexColors: true,
          roughness: 0.45,
          emissive: base.clone(),
          emissiveIntensity: 0,
        }),
      )
      return { geometry, steps, perStep, mat, base }
    })

    const { w: sheetW, d: sheetD } = sheetSize(n)
    const slots = sheetSlots(n)
    const sheetTex = keep(canvasTexture(1024, Math.round((1024 * sheetD) / sheetW)))
    const sheet = {
      geo: keep(sheetGeometry(sheetW, sheetD, slots.map(([x, z]) => [x, z - 0.2] as [number, number]))),
      mats: [
        keep(new THREE.MeshStandardMaterial({ map: sheetTex, normalMap: tex.linen.normal, roughness: 0.9 })),
        chip(),
      ],
      tex: sheetTex,
    }

    const perTrack = tier === 'high' ? 2 : 1
    const cubeSpecs = layout.tracks.flatMap((tr, k) =>
      Array.from({ length: perTrack }, (_, i) => ({
        track: k,
        toHub: tr.flow === 'out' || (tr.flow === 'both' && i % 2 === 1),
        side: tr.flow === 'both' ? (i % 2 ? 0.024 : -0.024) : 0,
        phase: (i + (k % 3) / 3) / perTrack,
      })),
    )
    const cubeMat = keep(new THREE.MeshStandardMaterial({ map: tex.wood.map, normalMap: tex.wood.normal, roughness: 0.6 }))
    const meepleMat = keep(new THREE.MeshStandardMaterial({ map: tex.wood.map, normalMap: tex.wood.normal, roughness: 0.58 }))
    const walnut = keep(
      new THREE.MeshStandardMaterial({
        map: tex.walnut.map,
        normalMap: tex.walnut.normal,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: tex.walnut.rough,
        roughness: 0.85,
      }),
    )
    return { disposables, cardGeo, cubeGeo, hubGeo, bandGeo, backTex, cards, hubs, tracks, sheet, slots, cubeSpecs, cubeMat, meepleMat, walnut }
  }, [layout, projects, n, tex, faceW, tier])

  useEffect(() => () => scene.disposables.forEach((d) => d.dispose()), [scene])

  // ── Impresión de caras, dorsos, bandas, discos, rótulos y plancha ──
  const art = useRef<CardArt | null>(null)
  const posters = useRef<Record<string, HTMLImageElement | null>>({})
  const painted = useRef(false)
  const copyFor = useRef((id: string) => {
    const p = projects.find((x) => x.id === id)!
    return { pitch: t(p.pitch), cost: t(T.cost), production: t(T.production), sealed: t(T.sealed) }
  })
  copyFor.current = (id: string) => {
    const p = projects.find((x) => x.id === id)!
    return { pitch: t(p.pitch), cost: t(T.cost), production: t(T.production), sealed: t(T.sealed) }
  }

  useEffect(() => {
    let alive = true
    const paintCard = (k: number) => {
      const p = projects[k]
      const c = scene.cards[k]
      if (!art.current) return
      paintFace(c.faceTex.image as HTMLCanvasElement, p, copyFor.current(p.id), art.current, posters.current[p.id] ?? null)
      c.faceTex.needsUpdate = true
      if (c.bandTex) {
        paintBand(c.bandTex.image as HTMLCanvasElement, p, copyFor.current(p.id), art.current)
        c.bandTex.needsUpdate = true
      }
    }
    ;(async () => {
      await fontsReady()
      const a = await cardArt()
      if (!alive) return
      art.current = a
      for (const [suit, tx] of Object.entries(scene.backTex)) {
        paintBack(tx.image as HTMLCanvasElement, suit as keyof typeof SUIT_COLOR, a)
        tx.needsUpdate = true
      }
      projects.forEach((_, k) => paintCard(k))
      paintSheet(scene.sheet.tex.image as HTMLCanvasElement, a, content.profile.name)
      scene.sheet.tex.needsUpdate = true
      const wood = await tex.woodImage
      await Promise.all(
        layout.hubs.map(async (h, k) => {
          await paintHub(scene.hubs[k].top.image as HTMLCanvasElement, h.resource, wood)
          scene.hubs[k].top.needsUpdate = true
          paintLabel(scene.hubs[k].label.image as HTMLCanvasElement, h.name)
          scene.hubs[k].label.needsUpdate = true
        }),
      )
      if (!alive) return
      painted.current = true
      invalidate()
    })()
    // los pósteres llegan cuando llegan: cada uno vuelve a imprimir su carta
    projects.forEach((p, k) =>
      void loadImage(p.preview.poster).then((img) => {
        posters.current[p.id] = img
        if (alive && img) {
          paintCard(k)
          invalidate()
        }
      }),
    )
    return () => {
      alive = false
    }
  }, [scene, projects, layout, locale, tex, invalidate])

  // ── Meeple: el horneado si existe; si no, el perfil extruido ──
  const meeple = useRef<THREE.Mesh>(null)
  useEffect(() => {
    let alive = true
    const fallback = meepleGeometry()
    if (meeple.current) meeple.current.geometry = fallback
    void loadMeeple().then((geo) => {
      if (!alive || !geo || !meeple.current) return
      geo.computeBoundingBox()
      const box = geo.boundingBox!
      const h = box.max.y - box.min.y || 1
      geo.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2)
      geo.scale(1 / h, 1 / h, 1 / h)
      meeple.current.geometry = geo
      fallback.dispose()
      invalidate()
    })
    return () => {
      alive = false
      meeple.current?.geometry.dispose()
    }
  }, [invalidate])

  // ── Estado del troquelado ──
  const phase = useRef<Phase>('wait')
  const sceneT = useRef(0)
  const END = introEnd(n)
  const settled = useRef(false)
  useEffect(() => {
    let alive = true
    const timeout = new Promise((r) => setTimeout(r, 3000))
    void Promise.race([loadsSettled(), timeout]).then(() => {
      if (!alive) return
      settled.current = true
      onSettled()
      invalidate()
    })
    return () => {
      alive = false
    }
  }, [onSettled, invalidate])

  const finish = () => {
    phase.current = 'done'
    sceneT.current = Math.max(sceneT.current, END)
    stage.set({ introDone: true })
  }

  useEffect(() => {
    if (reducedMotion || still) return
    // clic o tecla: estado final
    const skip = () => {
      if (phase.current !== 'done') {
        finish()
        invalidate()
      }
    }
    window.addEventListener('pointerdown', skip, { passive: true })
    window.addEventListener('keydown', skip)
    return () => {
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', skip)
    }
  })

  // ── Cursor: levantar cartas en el hero (raycast desde window) ──
  const pointer = useRef({ ndc: new THREE.Vector2(), active: false })
  const ownHover = useRef<string | null>(null)
  useEffect(() => {
    if (still || window.matchMedia('(pointer: coarse)').matches) return
    const move = (e: PointerEvent) => {
      const el = e.target as Element | null
      pointer.current.active = e.pointerType === 'mouse' && !el?.closest?.('a, button, input, select, textarea, [role="button"], .linen')
      pointer.current.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
    }
    const leave = () => (pointer.current.active = false)
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      if (ownHover.current) stage.set({ hoveredProject: null })
    }
  }, [still])

  // ── Datos por pieza ──
  const index = useMemo(() => new Map(projects.map((p, k) => [p.id, k])), [projects])
  const targets = useMemo(
    () =>
      projects.map((p) => {
        const c = layout.cards.find((x) => x.id === p.id)!
        return { x: c.x, z: c.z, tapped: c.tapped, faceDown: p.status === 'private' }
      }),
    [projects, layout],
  )
  const trackStart = useMemo(() => layout.tracks.map((tr) => cardTimes(index.get(tr.project)!).touch), [layout, index])
  const hubStart = useMemo(
    () =>
      layout.hubs.map((h) =>
        Math.min(...layout.tracks.filter((tr) => tr.service === h.id).map((tr) => cardTimes(index.get(tr.project)!).touch)) - 0.12,
      ),
    [layout, index],
  )

  const groups = useRef<(THREE.Group | null)[]>([])
  const meshes = useRef<(THREE.Mesh | null)[]>([])
  const prodCubes = useRef<(THREE.Mesh | null)[]>([])
  const hubGroups = useRef<(THREE.Group | null)[]>([])
  const labels = useRef<(THREE.Mesh | null)[]>([])
  const trackMeshes = useRef<(THREE.Mesh | null)[]>([])
  const sheetRef = useRef<THREE.Mesh>(null)
  const cubes = useRef<THREE.InstancedMesh>(null)
  const anim = useRef({
    lift: projects.map(() => 0),
    tilt: projects.map(() => 0),
    emph: projects.map(() => 1),
    burn: layout.tracks.map(() => 0),
    trackDim: layout.tracks.map(() => 1),
    hubDim: layout.hubs.map(() => 1),
    litKey: '',
    lit: new Set<string>(),
  })
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const tint = useMemo(() => new THREE.Color(), [])

  useEffect(() => {
    // los colores por instancia existen desde el primer frame (el shader los necesita al compilar)
    const mesh = cubes.current
    if (!mesh) return
    scene.cubeSpecs.forEach((c, i) => mesh.setColorAt(i, new THREE.Color(RESOURCE_COLOR[layout.tracks[c.track].resource])))
  }, [scene, layout])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 20)
    const s = stage.get()
    const a = anim.current
    let busy = false

    if (painted.current && settled.current && phase.current === 'wait') {
      if (reducedMotion || still || s.section !== 'hero' || window.scrollY > window.innerHeight * 0.5) finish()
      else phase.current = 'run'
    }
    if (phase.current === 'run') {
      sceneT.current += dt
      if (sceneT.current >= END) finish()
      busy = true
    } else if (phase.current === 'done' && !reducedMotion && !still) {
      sceneT.current += dt
      busy = true
    }
    const time = reducedMotion || still ? END + 2.6 : sceneT.current
    const t = phase.current === 'done' ? Math.max(time, END) : phase.current === 'run' ? time : 0
    const ready = painted.current

    // cursor sobre las cartas (solo en el hero, con el tableau ya armado)
    if (pointer.current.active && s.section === 'hero' && phase.current === 'done') {
      raycaster.setFromCamera(pointer.current.ndc, camera)
      const hit = raycaster.intersectObjects(meshes.current.filter(Boolean) as THREE.Mesh[], false)[0]
      const id = (hit?.object.userData.id as string | undefined) ?? null
      if (id !== ownHover.current) {
        ownHover.current = id
        stage.set({ hoveredProject: id })
      }
    } else if (ownHover.current) {
      ownHover.current = null
      stage.set({ hoveredProject: null })
    }

    const key = `${s.focusedProject}|${s.hoveredProject}|${s.highlightedTech}`
    if (key !== a.litKey) {
      a.litKey = key
      a.lit = litSet(s)
    }
    const anyLit = a.lit.size > 0
    const fade = reducedMotion ? 0 : 0.14

    // cartas: pose del troquelado + levantar hacia la lámpara + atenuar fuera del corredor
    projects.forEach((p, k) => {
      const g = groups.current[k]
      if (!g) return
      g.visible = ready
      const pose = cardPose(t, k, scene.slots[k], targets[k])
      const done = phase.current === 'done'
      const focused = done && s.focusedProject === p.id
      const hovered = done && s.hoveredProject === p.id
      const liftTo = focused ? 0.62 : hovered ? 0.16 : 0
      const tiltTo = focused ? 0.3 : hovered ? 0.08 : 0
      const up = liftTo > a.lift[k]
      a.lift[k] = approach(a.lift[k], liftTo, dt, reducedMotion ? 0 : up ? 0.06 : 0.13)
      a.tilt[k] = approach(a.tilt[k], tiltTo, dt, reducedMotion ? 0 : up ? 0.06 : 0.13)
      g.position.set(pose.x, pose.y + a.lift[k], pose.z)
      g.rotation.set(pose.rx + a.tilt[k], pose.ry, pose.rz)
      const e = !anyLit || a.lit.has(p.id) ? 1 : DIM
      a.emph[k] = approach(a.emph[k], e, dt, fade)
      if (Math.abs(a.lift[k] - liftTo) > 1e-3 || Math.abs(a.emph[k] - e) > 1e-3) busy = true
      const c = scene.cards[k]
      for (const m of [c.face, c.back, c.edge]) m.color.setScalar(a.emph[k])
      c.band?.forEach((m) => m.color.setScalar(a.emph[k]))
      const prod = prodCubes.current[k]
      if (prod) {
        const start = cardTimes(k).touch + 0.35
        prod.visible = t >= start
        prod.position.y = CARD_T / 2 + CUBE / 2 + dropHeight(t, start, 0.5)
        c.prod!.color.set(SUIT_COLOR[p.suit].color).multiplyScalar(a.emph[k])
      }
      if (k === 0 && meeple.current) {
        const start = cardTimes(0).touch + 0.25
        meeple.current.visible = t >= start
        meeple.current.position.y = CARD_T / 2 + dropHeight(t, start, 0.7)
        scene.meepleMat.color.setScalar(a.emph[0])
      }
    })

    // plancha troquelada: se va por debajo de las cartas en el aire
    const sheet = sheetRef.current
    if (sheet) {
      const [, out] = sheetWindow(n)
      sheet.visible = ready && phase.current !== 'done' && t < out
      sheet.position.z = 0.2 - sheetOffset(t, n) * 14
    }

    // hubs: caen antes de que su vía llegue; el rótulo aparece con ellos
    layout.hubs.forEach((h, k) => {
      const g = hubGroups.current[k]
      if (!g) return
      const start = hubStart[k]
      g.visible = ready && t >= start
      g.position.set(h.x, HUB_H / 2 + dropHeight(t, start, 0.7), h.z)
      const on = !anyLit || layout.tracks.some((tr) => tr.service === h.id && a.lit.has(tr.project))
      a.hubDim[k] = approach(a.hubDim[k], on ? 1 : DIM, dt, fade)
      const m = scene.hubs[k]
      m.side.color.set(RESOURCE_COLOR[h.resource]).multiplyScalar(a.hubDim[k])
      m.cap.color.setScalar(a.hubDim[k])
      m.labelMat.opacity = Math.min(1, Math.max(0, (t - start - 0.2) / 0.3)) * (0.35 + 0.6 * a.hubDim[k])
    })

    // vías: se dibujan desde la carta; el corredor activo arde, el resto se apaga sin perderse
    layout.tracks.forEach((tr, k) => {
      const mesh = trackMeshes.current[k]
      if (!mesh) return
      const r = scene.tracks[k]
      const prog = drawProgress(t, trackStart[k])
      mesh.visible = ready && prog > 0
      r.geometry.setDrawRange(0, Math.round(prog * r.steps) * r.perStep)
      const inCorridor = a.lit.has(tr.project)
      a.burn[k] = approach(a.burn[k], inCorridor ? 1 : 0, dt, fade)
      a.trackDim[k] = approach(a.trackDim[k], !anyLit || inCorridor ? 1 : 0.38, dt, fade)
      r.mat.color.copy(r.base).multiplyScalar(a.trackDim[k] * (1 + 0.25 * a.burn[k]))
      r.mat.emissiveIntensity = 0.85 * a.burn[k]
      if (prog > 0 && prog < 1) busy = true
    })

    // cubos: velocidad constante (DUR.cubeSpeed), frenan solo en los hubs
    const mesh = cubes.current
    if (mesh) {
      scene.cubeSpecs.forEach((c, i) => {
        const tr = layout.tracks[c.track]
        const b = Math.min(0.55, tr.length * 0.4)
        const run = (tr.length + b) / DUR.cubeSpeed
        const cycle = run + 0.7
        const since = time - (trackStart[c.track] + DRAW + 0.1)
        let scale = 0
        let s2 = 0
        if (ready && since >= 0) {
          const local = (since + c.phase * cycle) % cycle
          if (local <= run) {
            s2 = cubeDistance(tr, local * DUR.cubeSpeed, c.toHub)
            scale = Math.min(1, s2 / 0.14)
          }
        }
        const [x, z, angle] = pointAlong(tr.points, s2)
        dummy.position.set(x - Math.sin(angle) * c.side, CUBE / 2 + 0.003, z + Math.cos(angle) * c.side)
        dummy.rotation.set(0, -angle, 0)
        dummy.scale.setScalar(scale)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        tint.set(RESOURCE_COLOR[tr.resource]).multiplyScalar(a.trackDim[c.track])
        mesh.setColorAt(i, tint)
      })
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }

    if (busy) invalidate()
  })

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow material={scene.walnut}>
        <planeGeometry args={[70, 70]} />
      </mesh>

      <mesh ref={sheetRef} geometry={scene.sheet.geo} material={scene.sheet.mats} position-y={0} castShadow receiveShadow visible={false} />

      {projects.map((p, k) => {
        const c = scene.cards[k]
        return (
          <group key={p.id} ref={(el) => void (groups.current[k] = el)} visible={false}>
            <mesh
              ref={(el) => void (meshes.current[k] = el)}
              geometry={scene.cardGeo}
              material={[c.back, c.face, c.edge]}
              userData={{ id: p.id }}
              castShadow
              receiveShadow
            />
            {c.band && <mesh geometry={scene.bandGeo} material={c.band} castShadow receiveShadow />}
            {c.prod && (
              <mesh
                ref={(el) => void (prodCubes.current[k] = el)}
                geometry={scene.cubeGeo}
                material={c.prod}
                position={[CARD_W / 2 - 0.24, 0, CARD_D / 2 - 0.42]}
                rotation-y={0.35}
                castShadow
              />
            )}
            {k === 0 && (
              <mesh
                ref={meeple}
                material={scene.meepleMat}
                position={[CARD_W / 2 - 0.27, 0, CARD_D / 2 - 0.4]}
                rotation-y={-0.25}
                scale={MEEPLE_H}
                castShadow
              />
            )}
          </group>
        )
      })}

      {layout.hubs.map((h, k) => {
        const m = scene.hubs[k]
        return (
          <group key={h.id}>
            <group ref={(el) => void (hubGroups.current[k] = el)} visible={false}>
              <mesh geometry={scene.hubGeo} material={[m.side, m.cap, m.side]} rotation-y={-Math.PI / 2} castShadow receiveShadow />
            </group>
            <mesh
              ref={(el) => void (labels.current[k] = el)}
              geometry={m.labelGeo}
              material={m.labelMat}
              position={[h.label.x, 0.003, h.label.z]}
              rotation-x={-Math.PI / 2}
            />
          </group>
        )
      })}

      {layout.tracks.map((tr, k) => (
        <mesh
          key={tr.id}
          ref={(el) => void (trackMeshes.current[k] = el)}
          geometry={scene.tracks[k].geometry}
          material={scene.tracks[k].mat}
          receiveShadow
          visible={false}
        />
      ))}

      <instancedMesh ref={cubes} args={[scene.cubeGeo, scene.cubeMat, scene.cubeSpecs.length]} castShadow frustumCulled={false} />
    </group>
  )
}
