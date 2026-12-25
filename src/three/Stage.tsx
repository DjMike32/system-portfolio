import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { content } from '../content/content'
import type { Tier } from '../lib/env'
import { layoutTableau } from './layout'
import { LAMP } from './palette'
import { Rig, type Capture } from './Rig'
import { Tableau } from './Tableau'

function readCapture(): Capture {
  const c = new URLSearchParams(location.search).get('capture')
  return c === 'poster' || c === 'og' ? c : null
}

interface Props {
  tier: Exclude<Tier, 'off'>
  reducedMotion: boolean
  /** Se perdió el contexto WebGL: el inicio vuelve al póster. */
  onLost: () => void
}

/** La mesa: un Canvas detrás del inicio que se va con el scroll y solo se dibuja mientras se ve. */
export default function Stage({ tier, reducedMotion, onLost }: Props) {
  const layout = useMemo(() => layoutTableau(content), [])
  const capture = useMemo(readCapture, [])
  const ref = useRef<HTMLDivElement>(null)
  const [onScreen, setOnScreen] = useState(true)
  const [tabVisible, setTabVisible] = useState(() => document.visibilityState === 'visible')
  const [ready, setReady] = useState(false)
  const high = tier === 'high'
  const running = onScreen && tabVisible

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    io.observe(ref.current!)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      io.disconnect()
    }
  }, [])

  const onSettled = useCallback(() => setReady(true), [])

  return (
    <div ref={ref} aria-hidden="true" className="hero__stage" data-ready={ready || undefined}>
      <Canvas
        frameloop={running ? 'demand' : 'never'}
        dpr={high ? [1, 1.5] : 1}
        shadows={high ? 'soft' : false}
        resize={{ scroll: false }}
        camera={{ fov: 32, near: 0.1, far: 120, position: [0, 9, 9] }}
        gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: capture !== null }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping
          gl.shadowMap.autoUpdate = false
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault()
            onLost()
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
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-radius={6}
        />
        <directionalLight position={[-6, 5, -4]} intensity={0.25} color="#9fb4d8" />
        <Tableau
          layout={layout}
          tier={tier}
          reducedMotion={reducedMotion}
          still={capture !== null}
          running={running}
          onSettled={onSettled}
        />
        <Rig layout={layout} capture={capture} />
      </Canvas>
    </div>
  )
}
