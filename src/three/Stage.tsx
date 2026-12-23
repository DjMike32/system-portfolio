import { Canvas } from '@react-three/fiber'
import { useProgress } from '@react-three/drei'
import { useCallback, useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { content } from '../content/content'
import type { Tier } from '../lib/env'
import { stage } from '../lib/stage'
import { layoutTableau } from './layout'
import { LAMP } from './palette'
import { Rig, type Capture } from './Rig'
import { Tableau } from './Tableau'

/** Lleva el progreso de carga de three al marcador del chrome. */
function Progress() {
  const progress = useProgress((s) => s.progress)
  useEffect(() => {
    if (!stage.get().ready) stage.set({ loadProgress: Math.min(0.95, progress / 100) })
  }, [progress])
  return null
}

function readCapture(): Capture {
  const c = new URLSearchParams(location.search).get('capture')
  return c === 'poster' || c === 'og' ? c : null
}

/** La mesa: Canvas fijo detrás del DOM; toda la interacción entra por el DOM y el stage. */
export default function Stage({ tier, reducedMotion }: { tier: Tier; reducedMotion: boolean }) {
  const layout = useMemo(() => layoutTableau(content), [])
  const capture = useMemo(readCapture, [])
  const [visible, setVisible] = useState(() => document.visibilityState === 'visible')
  const [lost, setLost] = useState(false)
  const high = tier === 'high'

  useEffect(() => {
    const onVis = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const onSettled = useCallback(() => stage.set({ loadProgress: 1, ready: true }), [])

  if (tier === 'off' || lost) return null
  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
      <Canvas
        frameloop={visible ? 'demand' : 'never'}
        dpr={high ? [1, 1.75] : 1}
        shadows={high ? 'soft' : false}
        camera={{ fov: 32, near: 0.1, far: 120, position: [0, 9, 9] }}
        gl={{ antialias: !high, powerPreference: 'high-performance', preserveDrawingBuffer: capture !== null }}
        onCreated={({ gl }) => {
          gl.toneMapping = high ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault()
            // Sin contexto la página sigue completa en DOM sobre el nogal del body.
            stage.set({ ready: true, introDone: true })
            setLost(true)
          })
        }}
      >
        <color attach="background" args={['#120c08']} />
        <fog attach="fog" args={['#120c08', 14, 34]} />
        <hemisphereLight args={['#ffe6c4', '#1a120c', 0.35]} />
        <spotLight
          position={[2.5, 11, 4]}
          angle={0.62}
          penumbra={0.85}
          intensity={260}
          decay={2}
          color={LAMP}
          castShadow={high}
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-radius={6}
        />
        <directionalLight position={[-6, 5, -4]} intensity={0.25} color="#9fb4d8" />
        <Progress />
        <Tableau layout={layout} tier={high ? 'high' : 'low'} reducedMotion={reducedMotion} still={capture !== null} onSettled={onSettled} />
        <Rig layout={layout} post={high} reducedMotion={reducedMotion} capture={capture} />
      </Canvas>
    </div>
  )
}
