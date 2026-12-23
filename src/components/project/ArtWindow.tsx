import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ui } from '../../content/ui'
import type { Project } from '../../content/types'
import { useI18n } from '../../lib/i18n'
import { prefersReducedMotion } from '../../lib/motion'
import { SuitIcon, SUIT_META } from '../icons/suits'
import { Tile } from '../ui/Tile'
import { engineCopy as copy } from './copy'

/**
 * Ventana de arte de la carta: póster siempre debajo y el video en bucle
 * encima, que solo corre con ≥ 50 % visible, la carta activa y movimiento
 * permitido. Con movimiento reducido, el póster y una ficha «Reproducir».
 * Si falla el video queda el póster; si falla el póster, una cara impresa.
 */
export function ArtWindow({ project, active = true }: { project: Project; active?: boolean }) {
  const { t } = useI18n()
  const { preview, suit, name } = project
  const ref = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [reduced] = useState(prefersReducedMotion)
  const [visible, setVisible] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)
  const [posterFailed, setPosterFailed] = useState(false)
  const [userPlay, setUserPlay] = useState(false)
  // el video se muestra solo tras su primer fotograma: si nunca carga, queda el póster
  const [started, setStarted] = useState(false)

  const sources = [
    preview.webm && { src: preview.webm, type: 'video/webm' },
    preview.mp4 && { src: preview.mp4, type: 'video/mp4' },
  ].filter((s): s is { src: string; type: string } => Boolean(s))
  const hasVideo = sources.length > 0 && !videoFailed
  const playing = hasVideo && active && visible && (!reduced || userPlay)

  useEffect(() => {
    const el = ref.current
    if (!el || !hasVideo) return
    const io = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.5), {
      threshold: [0, 0.5, 1],
    })
    io.observe(el)
    return () => io.disconnect()
  }, [hasVideo])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    // play() puede rechazarse (ahorro de datos, política del navegador): queda el póster
    if (playing) video.play()?.catch(() => {})
    else if (!video.paused) video.pause()
  }, [playing])

  return (
    <figure ref={ref} className="art" data-suit={suit}>
      {posterFailed ? (
        <div className="art__fallback" role="img" aria-label={t(preview.alt)}>
          <SuitIcon suit={suit} size={56} color={SUIT_META[suit].onColor} />
          <span className="art__fallback-name">{name}</span>
        </div>
      ) : (
        <img
          className="art__media"
          src={preview.poster}
          alt={t(preview.alt)}
          width={1280}
          height={800}
          loading="lazy"
          decoding="async"
          onError={() => setPosterFailed(true)}
        />
      )}
      {hasVideo && (
        <video
          ref={videoRef}
          className="art__media art__video"
          muted
          loop
          playsInline
          preload="none"
          poster={posterFailed ? undefined : preview.poster}
          width={1280}
          height={800}
          aria-hidden
          tabIndex={-1}
          data-started={started || undefined}
          onPlaying={() => setStarted(true)}
          onError={() => setVideoFailed(true)}
        >
          {sources.map((s, i) => (
            <source
              key={s.src}
              src={s.src}
              type={s.type}
              // el error del último <source> significa que ninguno sirvió
              onError={i === sources.length - 1 ? () => setVideoFailed(true) : undefined}
            />
          ))}
        </video>
      )}
      {preview.synthetic && <figcaption className="art__stamp">{t(ui.synthetic)}</figcaption>}
      {project.status === 'private' && (
        <span className="art__seal" aria-hidden>
          {t(copy.status.private)}
        </span>
      )}
      {hasVideo && reduced && (
        <Tile
          face="walnut"
          className="art__play"
          icon={userPlay ? <Pause size={18} strokeWidth={1.75} /> : <Play size={18} strokeWidth={1.75} />}
          onClick={() => setUserPlay((v) => !v)}
        >
          {t(userPlay ? copy.pause : copy.play)}
          <span className="sr-only"> · {name}</span>
        </Tile>
      )}
    </figure>
  )
}
